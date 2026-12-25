// Zama FHEVM client: encrypts user inputs in the browser before they go onchain,
// and decrypts values the connected wallet is allowed to see.
//
// Two modes, picked by VITE_CHAIN_ID:
//   - BSC testnet: the real Zama protocol (WASM encryption + Zama relayer).
//   - Local Hardhat node: Zama's "cleartext" mock, which talks to the mock contracts that
//     `npm run chain` deploys. Same API, no relayer, no WASM, instant.
//
// The SDK is loaded lazily, only when a page actually needs encryption.
// API docs: https://docs.zama.org/protocol

import { createPublicClient, getAddress, http } from 'viem'
import { sepolia as sepoliaViem } from 'viem/chains'
import { env } from '../config/env.js'
import { isLocal } from '../config/chains.js'

// Addresses of the mock FHEVM stack that `@fhevm/hardhat-plugin-v3` deploys on every fresh local node.
// They never change: they come from a fixed deployer account (printed by `npx hardhat node -vvv`).
const LOCAL_STACK = {
  acl: '0x50157CFfD6bBFA2DECe204a89ec419c23ef5755D',
  inputVerifier: '0x36772142b74871f255CbD7A3e89B401d3e45825f',
  kmsVerifier: '0x901F8942346f7AB3a01F6D7613119Bca447Bb030',
  protocolConfig: '0x44aA028fd264C76BF4A8f8B4d8A5272f6AE25CAc',
  gatewayChainId: 100733346448153,
  decryption: '0xEaaA2FC6BC259dF015Aa7Dc8e59e0B67df622721',
  inputVerification: '0x6189F6c0c3E40B4a3c72ec86262295D78d845297',
}

const c = (address) => ({ address: getAddress(address) })

let clientPromise

async function createClient(publicClient) {
  const viemSdk = await import('@fhevm/sdk/viem')
  const { bscTestnet, sepolia, defineFhevmChain } = await import('@fhevm/sdk/chains')

  // The SDK requires a global runtime config before any client is created.
  if (!viemSdk.hasFhevmRuntimeConfig()) viemSdk.setFhevmRuntimeConfig({})

  if (isLocal) {
    const { createFhevmCleartextClient } = await import('@fhevm/sdk/viem/cleartext')
    const chain = defineFhevmChain({
      id: 31337,
      fhevm: {
        contracts: {
          acl: c(LOCAL_STACK.acl),
          inputVerifier: c(LOCAL_STACK.inputVerifier),
          kmsVerifier: c(LOCAL_STACK.kmsVerifier),
          protocolConfig: c(LOCAL_STACK.protocolConfig),
        },
        relayerUrl: env.localRpcUrl, // required by the type, unused in cleartext mode
        gateway: {
          id: LOCAL_STACK.gatewayChainId,
          contracts: { decryption: c(LOCAL_STACK.decryption), inputVerification: c(LOCAL_STACK.inputVerification) },
        },
      },
    })
    const client = createFhevmCleartextClient({ publicClient, chain })
    await client.ready
    return client
  }

  // Zama's key-management contract lives on Ethereum, not on BSC. The SDK checks the FHE public key
  // against it before encrypting, so it needs a read-only Ethereum client. BSC testnet uses
  // Zama's testnet protocol, which is verified on Sepolia.
  const sepoliaClient = createPublicClient({ chain: sepoliaViem, transport: http(env.sepoliaRpcUrl) })
  return viemSdk.createFhevmClient({
    publicClient,
    chain: bscTestnet,
    options: { keyVerification: { chain: sepolia, client: sepoliaClient } },
  })
}

export function getFhevmClient(publicClient) {
  if (!clientPromise) {
    clientPromise = createClient(publicClient)
    // Allow a retry if loading fails (for example a network error)
    clientPromise.catch(() => {
      clientPromise = undefined
    })
  }
  return clientPromise
}

// ---------- Encrypt ----------

/** Encrypts a uint64 for `contractAddress`, bound to `userAddress`. Returns { handle, inputProof } for the contract call. */
export async function encryptUint64({ publicClient, value, contractAddress, userAddress }) {
  const client = await getFhevmClient(publicClient)
  const res = await client.encryptValue({ value: { type: 'euint64', value }, contractAddress, userAddress })
  return { handle: res.encryptedValue, inputProof: res.inputProof }
}

// ---------- Decrypt (user decryption) ----------
// Decrypting needs a permit the user signs once (EIP-712, free, no transaction). One permit covers every
// contract of the app, kept in memory for this session only. It never leaves the browser.

const PERMIT_SECONDS = 24 * 60 * 60
const permits = new Map() // key: user → { transportKeyPair, signedPermit, expiresAt, contracts }

async function getPermit(client, publicClient, walletClient, contractAddresses) {
  const user = walletClient.account.address
  const key = user.toLowerCase()
  const wanted = contractAddresses.map((a) => a.toLowerCase())
  const cached = permits.get(key)
  if (cached && cached.expiresAt > Date.now() + 60_000 && wanted.every((a) => cached.contracts.includes(a))) return cached

  const transportKeyPair = await client.generateTransportKeyPair()
  // The verifier checks the start against the CHAIN's clock, not ours. A local Hardhat node only mines a block
  // when a transaction arrives, so its latest timestamp can lag real time by hours: start from whichever is
  // earlier, minus a margin for clock skew.
  const latest = await publicClient.getBlock()
  const startTimestamp = Math.min(Math.floor(Date.now() / 1000), Number(latest.timestamp)) - 60
  const signedPermit = await client.signDecryptionPermit({
    contractAddresses,
    startTimestamp,
    durationSeconds: PERMIT_SECONDS,
    signerAddress: user,
    signer: walletClient, // the wallet shows a sign request (no gas, no transaction)
    transportKeyPair,
  })
  const entry = { transportKeyPair, signedPermit, expiresAt: (startTimestamp + PERMIT_SECONDS) * 1000, contracts: wanted }
  permits.set(key, entry)
  return entry
}

export function hasPermit(userAddress) {
  const p = permits.get(String(userAddress).toLowerCase())
  return Boolean(p && p.expiresAt > Date.now() + 60_000)
}

/**
 * Decrypts several handles from ONE contract that the connected wallet may read.
 * permitContracts lists every contract the session permit should cover (sign once for all).
 * Returns the clear values in the same order (bigint for euint64).
 */
export async function decryptHandles({ publicClient, walletClient, contractAddress, handles, permitContracts }) {
  const client = await getFhevmClient(publicClient)
  const { transportKeyPair, signedPermit } = await getPermit(client, publicClient, walletClient, permitContracts ?? [contractAddress])
  const values = await client.decryptValues({ encryptedValues: handles, contractAddress, transportKeyPair, signedPermit })
  return values.map((v) => v.value)
}
