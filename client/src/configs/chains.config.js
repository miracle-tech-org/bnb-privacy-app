import { bscTestnet, hardhat } from "wagmi/chains";
import { env } from "configs/env.config";

// The chain the whole app works on, picked by VITE_CHAIN_ID:
//   31337 → local Hardhat node (free test ETH, Zama mock encryption)
//   97    → BSC testnet (real Zama network)
export const isLocal = env.chainId === hardhat.id;
export const targetChain = isLocal ? hardhat : bscTestnet;

/** Where to look at a transaction: our built-in explorer locally, BscScan on testnet. */
export function explorerTxUrl(hash) {
  return isLocal
    ? `/dashboards/explorer?tx=${hash}`
    : `https://testnet.bscscan.com/tx/${hash}`;
}
