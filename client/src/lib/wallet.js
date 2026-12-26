import { useCallback } from "react";
import { useConfig } from "wagmi";
import {
  getAccount,
  simulateContract,
  switchChain,
  writeContract,
} from "wagmi/actions";
import { env } from "configs/env.config";
import { isLocal, targetChain } from "configs/chains.config";

// Real wallets (MetaMask especially) start on Ethereum mainnet, and refuse to send a transaction or
// sign a decryption permit for another network than the active one. Everything that talks to the
// wallet goes through ensureChain() first.

/** RPC handed to the wallet if it doesn't know the network yet (e.g. the local Hardhat chain). */
const walletRpcUrl = isLocal
  ? env.localRpcUrl
  : (env.bscTestnetRpcUrl ?? targetChain.rpcUrls.default.http[0]);

export function isWrongChain(chainId) {
  return chainId !== undefined && chainId !== targetChain.id;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Asks the wallet to switch to the app's network (adding it first if needed). No-op if already there. */
export async function ensureChain(config) {
  const { chainId, isConnected } = getAccount(config);
  if (!isConnected || !isWrongChain(chainId)) return;
  await switchChain(config, {
    chainId: targetChain.id,
    addEthereumChainParameter: {
      chainName: targetChain.name,
      nativeCurrency: targetChain.nativeCurrency,
      rpcUrls: [walletRpcUrl],
      blockExplorerUrls: isLocal ? undefined : ["https://testnet.bscscan.com"],
    },
  });
  // MetaMask answers the switch before it has finished applying it: a signature asked for in the
  // same instant is refused ("not authorized", 4100). Wait until the wallet reports the new network.
  for (let i = 0; i < 20 && isWrongChain(getAccount(config).chainId); i++)
    await sleep(100);
  await sleep(300);
}

const isNotAuthorized = (e) =>
  e?.code === 4100 ||
  e?.cause?.code === 4100 ||
  /not been authorized|unauthorized/i.test(e?.message ?? "");

/**
 * Runs a wallet request, riding out MetaMask's short "not authorized" (4100) window right after a
 * connect or network switch. If the site really lost its permission, asks for it again once.
 */
export async function withWallet(config, request) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await request();
    } catch (e) {
      if (!isNotAuthorized(e) || attempt >= 3) throw e;
      if (attempt < 2) {
        await sleep(600 * (attempt + 1));
        continue;
      }
      const provider = await getAccount(config).connector?.getProvider?.();
      await provider?.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
    }
  }
}

/**
 * Drop-in for wagmi's writeContractAsync: switches network if needed, then simulates the call so a
 * transaction that would fail shows the real reason (e.g. "Authorize the payroll contract first")
 * before the wallet opens, instead of the user paying gas for a failed transaction.
 */
export function useWrite() {
  const config = useConfig();
  return useCallback(
    async (params) => {
      await ensureChain(config);
      const { address } = getAccount(config);
      const { request } = await simulateContract(config, {
        ...params,
        account: address,
        chainId: targetChain.id,
      });
      return withWallet(config, () => writeContract(config, request));
    },
    [config],
  );
}
