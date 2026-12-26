import { useCallback } from 'react'
import { useConfig } from 'wagmi'
import { getAccount, simulateContract, switchChain, writeContract } from 'wagmi/actions'
import { env } from '../config/env.js'
import { isLocal, targetChain } from '../config/chains.js'

// Real wallets (MetaMask especially) start on Ethereum mainnet, and refuse to send a transaction or
// sign a decryption permit for another network than the active one. Everything that talks to the
// wallet goes through ensureChain() first.

/** RPC handed to the wallet if it doesn't know the network yet (e.g. the local Hardhat chain). */
const walletRpcUrl = isLocal ? env.localRpcUrl : (env.bscTestnetRpcUrl ?? targetChain.rpcUrls.default.http[0])

export function isWrongChain(chainId) {
  return chainId !== undefined && chainId !== targetChain.id
}

/** Asks the wallet to switch to the app's network (adding it first if needed). No-op if already there. */
export async function ensureChain(config) {
  const { chainId, isConnected } = getAccount(config)
  if (!isConnected || !isWrongChain(chainId)) return
  await switchChain(config, {
    chainId: targetChain.id,
    addEthereumChainParameter: {
      chainName: targetChain.name,
      nativeCurrency: targetChain.nativeCurrency,
      rpcUrls: [walletRpcUrl],
      blockExplorerUrls: isLocal ? undefined : ['https://testnet.bscscan.com'],
    },
  })
}

/**
 * Drop-in for wagmi's writeContractAsync: switches network if needed, then simulates the call so a
 * transaction that would fail shows the real reason (e.g. "Authorize the payroll contract first")
 * before the wallet opens, instead of the user paying gas for a failed transaction.
 */
export function useWrite() {
  const config = useConfig()
  return useCallback(
    async (params) => {
      await ensureChain(config)
      const { address } = getAccount(config)
      const { request } = await simulateContract(config, { ...params, account: address, chainId: targetChain.id })
      return writeContract(config, request)
    },
    [config],
  )
}
