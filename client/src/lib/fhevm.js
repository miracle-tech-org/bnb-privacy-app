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

import { createPublicClient, getAddress, http } from "viem";
import { sepolia as sepoliaViem } from "viem/chains";
import { env } from "configs/env.config";
import { isLocal } from "configs/chains.config";

// Addresses of the mock FHEVM stack that `@fhevm/hardhat-plugin-v3` deploys on every fresh local node.
// They never change: they come from a fixed deployer account (printed by `npx hardhat node -vvv`).
const LOCAL_STACK = {
  acl: "0x50157CFfD6bBFA2DECe204a89ec419c23ef5755D",
  inputVerifier: "0x36772142b74871f255CbD7A3e89B401d3e45825f",
  kmsVerifier: "0x901F8942346f7AB3a01F6D7613119Bca447Bb030",
  protocolConfig: "0x44aA028fd264C76BF4A8f8B4d8A5272f6AE25CAc",
  gatewayChainId: 100733346448153,
  decryption: "0xEaaA2FC6BC259dF015Aa7Dc8e59e0B67df622721",
  inputVerification: "0x6189F6c0c3E40B4a3c72ec86262295D78d845297",
};

const c = (address) => ({ address: getAddress(address) });

let clientPromise;

async function createClient(publicClient) {
  const viemSdk = await import("@fhevm/sdk/viem");
  const { bscTestnet, sepolia, defineFhevmChain } =
    await import("@fhevm/sdk/chains");

  // The SDK requires a global runtime config before any client is created.
  if (!viemSdk.hasFhevmRuntimeConfig()) viemSdk.setFhevmRuntimeConfig({});

  if (isLocal) {
    const { createFhevmCleartextClient } =
      await import("@fhevm/sdk/viem/cleartext");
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
          contracts: {
            decryption: c(LOCAL_STACK.decryption),
            inputVerification: c(LOCAL_STACK.inputVerification),
          },
        },
      },
    });
    const client = createFhevmCleartextClient({ publicClient, chain });
    await client.ready;
    return client;
  }

  // Zama's key-management contract lives on Ethereum, not on BSC. The SDK checks the FHE public key
  // against it before encrypting, so it needs a read-only Ethereum client. BSC testnet uses
  // Zama's testnet protocol, which is verified on Sepolia.
  const sepoliaClient = createPublicClient({
    chain: sepoliaViem,
    transport: http(env.sepoliaRpcUrl),
  });
  return viemSdk.createFhevmClient({
    publicClient,
    chain: bscTestnet,
    options: { keyVerification: { chain: sepolia, client: sepoliaClient } },
  });
}

export function getFhevmClient(publicClient) {
  if (!clientPromise) {
    clientPromise = createClient(publicClient);
    // Allow a retry if loading fails (for example a network error)
    clientPromise.catch(() => {
      clientPromise = undefined;
    });
  }
  return clientPromise;
}

// ---------- Encrypt ----------

/** Encrypts a uint64 for `contractAddress`, bound to `userAddress`. Returns { handle, inputProof } for the contract call. */
export async function encryptUint64({
  publicClient,
  value,
  contractAddress,
  userAddress,
}) {
  const client = await getFhevmClient(publicClient);
  const res = await client.encryptValue({
    value: { type: "euint64", value },
    contractAddress,
    userAddress,
  });
  return { handle: res.encryptedValue, inputProof: res.inputProof };
}

// ---------- Decrypt (user decryption) ----------
// Decrypting needs a permit the user signs once a day (EIP-712, free, no transaction). One permit covers
// every contract of the app. It is kept in this browser (memory + localStorage) so a page reload doesn't
// ask again, and is never sent to our server: only Zama's relayer sees it, together with the public half
// of a throwaway key pair that the KMS re-encrypts the result for.

const PERMIT_SECONDS = 24 * 60 * 60;
const STORAGE_KEY = "bnb-privacy.decrypt-permits";
const permits = new Map(); // key: chainId:user → { transportKeyPair, signedPermit, expiresAt, contracts }
const permitKey = (user) => `${env.chainId}:${String(user).toLowerCase()}`;
const isFresh = (p, wanted) =>
  p &&
  p.expiresAt > Date.now() + 60_000 &&
  wanted.every((a) => p.contracts.includes(a));

function readStored() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}
function writeStored(key, value) {
  const all = readStored();
  for (const [k, v] of Object.entries(all))
    if (!v || v.expiresAt < Date.now()) delete all[k]; // drop expired
  if (value) all[key] = value;
  else delete all[key];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    /* storage full or blocked: the permit still works for this page */
  }
}

/** Forgets this wallet's decryption permit (on sign-out). */
export function forgetPermit(userAddress) {
  permits.delete(permitKey(userAddress));
  writeStored(permitKey(userAddress), null);
}

async function getPermit(
  client,
  publicClient,
  walletClient,
  contractAddresses,
) {
  const user = walletClient.account.address;
  const key = permitKey(user);
  const wanted = contractAddresses.map((a) => a.toLowerCase());
  const cached = permits.get(key);
  if (isFresh(cached, wanted)) return cached;

  // A permit signed earlier in this browser (e.g. before a reload)
  const stored = readStored()[key];
  if (isFresh(stored, wanted)) {
    try {
      const transportKeyPair = await client.parseTransportKeyPair(
        stored.keyPair,
      );
      const signedPermit = await client.parseSignedDecryptionPermit({
        serializedPermit: stored.permit,
        transportKeyPair,
      });
      const entry = {
        transportKeyPair,
        signedPermit,
        expiresAt: stored.expiresAt,
        contracts: stored.contracts,
      };
      permits.set(key, entry);
      return entry;
    } catch {
      writeStored(key, null); // unreadable (e.g. SDK upgrade): sign a new one
    }
  }

  const transportKeyPair = await client.generateTransportKeyPair();
  // The verifier checks the start against the CHAIN's clock, not ours. A local Hardhat node only mines a block
  // when a transaction arrives, so its latest timestamp can lag real time by hours: start from whichever is
  // earlier, minus a margin for clock skew.
  const latest = await publicClient.getBlock();
  const startTimestamp =
    Math.min(Math.floor(Date.now() / 1000), Number(latest.timestamp)) - 60;
  const signedPermit = await client.signDecryptionPermit({
    contractAddresses,
    startTimestamp,
    durationSeconds: PERMIT_SECONDS,
    signerAddress: user,
    signer: walletClient, // the wallet shows a sign request (no gas, no transaction)
    transportKeyPair,
  });
  const entry = {
    transportKeyPair,
    signedPermit,
    expiresAt: (startTimestamp + PERMIT_SECONDS) * 1000,
    contracts: wanted,
  };
  permits.set(key, entry);
  try {
    writeStored(key, {
      keyPair: await client.serializeTransportKeyPair({ transportKeyPair }),
      permit: JSON.parse(
        JSON.stringify(
          await client.serializeSignedDecryptionPermit({ signedPermit }),
          bigintReplacer,
        ),
      ),
      expiresAt: entry.expiresAt,
      contracts: wanted,
    });
  } catch {
    /* not persisted: works for this page only */
  }
  return entry;
}

const bigintReplacer = (_, v) => (typeof v === "bigint" ? v.toString() : v);

/** True if this wallet has a valid permit in memory or saved in this browser (no signature needed). */
export function hasPermit(userAddress) {
  if (!userAddress) return false;
  const key = permitKey(userAddress);
  const p = permits.get(key) ?? readStored()[key];
  return Boolean(p && p.expiresAt > Date.now() + 60_000);
}

/** Loads the FHE SDK ahead of time (e.g. when a page with encrypted values opens), so the first click is fast. */
export function preloadFhevm(publicClient) {
  getFhevmClient(publicClient).catch(() => {});
}

/**
 * Decrypts several handles from ONE contract that the connected wallet may read.
 * permitContracts lists every contract the session permit should cover (sign once for all).
 * Returns the clear values in the same order (bigint for euint64).
 * onStage reports progress: 'loading' (SDK), 'sign' (waiting for the wallet), 'decrypt' (KMS round trip).
 */
export async function decryptHandles({
  publicClient,
  walletClient,
  contractAddress,
  handles,
  permitContracts,
  onStage,
}) {
  onStage?.("loading");
  const client = await getFhevmClient(publicClient);
  if (!hasPermit(walletClient.account.address)) onStage?.("sign");
  const { transportKeyPair, signedPermit } = await getPermit(
    client,
    publicClient,
    walletClient,
    permitContracts ?? [contractAddress],
  );
  onStage?.("decrypt");
  const run = () =>
    client.decryptValues({
      encryptedValues: handles,
      contractAddress,
      transportKeyPair,
      signedPermit,
    });
  let values;
  try {
    values = await run();
  } catch (e) {
    // The relayer occasionally drops a request on testnet: one quiet retry before reporting it
    if (!/fetch|network|timeout|50\d|relayer/i.test(String(e?.message ?? e)))
      throw e;
    values = await run();
  }
  return values.map((v) => v.value);
}
