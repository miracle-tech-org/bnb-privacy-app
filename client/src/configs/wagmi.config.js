import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  binanceWallet,
  injectedWallet,
  metaMaskWallet,
  okxWallet,
  rabbyWallet,
  trustWallet,
  walletConnectWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { createConfig, fallback, http } from "wagmi";
import { bscTestnet, hardhat } from "wagmi/chains";
import { env } from "configs/env.config";
import { targetChain } from "configs/chains.config";

// Mobile wallets and QR codes need a free WalletConnect (Reown) project ID: https://cloud.reown.com
// Without one, only browser-extension wallets are offered.
const walletGroups = env.walletConnectProjectId
  ? [
      {
        groupName: "Popular on BNB Chain",
        wallets: [metaMaskWallet, binanceWallet, trustWallet, okxWallet],
      },
      {
        groupName: "More",
        wallets: [rabbyWallet, walletConnectWallet, injectedWallet],
      },
    ]
  : [{ groupName: "Browser wallets", wallets: [injectedWallet] }];

if (!env.walletConnectProjectId) {
  console.warn(
    "VITE_WALLETCONNECT_PROJECT_ID is empty: only browser-extension wallets are available.",
  );
}

const connectors = connectorsForWallets(walletGroups, {
  appName: "BNB Privacy",
  projectId: env.walletConnectProjectId ?? "not-set",
});

// Only the chain the app targets (VITE_CHAIN_ID). Wallets on any other network get a "Wrong network" button.
export const wagmiConfig = createConfig({
  connectors,
  chains: [targetChain],
  // How often to check for new blocks and receipts. wagmi's default (4s) feels slow on a fast chain.
  pollingInterval: targetChain.id === hardhat.id ? 500 : 1500,
  transports: {
    // PublicNode first: BNB Chain's own public endpoints refuse eth_getLogs ("limit exceeded"),
    // which the payroll history and payslip lists need. The chain's default RPC stays as a backup.
    [bscTestnet.id]: fallback([
      http(env.bscTestnetRpcUrl ?? "https://bsc-testnet-rpc.publicnode.com"),
      http(),
    ]),
    [hardhat.id]: http(env.localRpcUrl),
  },
});

// RainbowKit always asks the wallet to switch network while connecting. If the user rejects that prompt
// (MetaMask shows a warning screen for a localhost network), the connection would never finish.
// So: try with the switch, and if only the switch was refused, connect on the current network instead;
// WalletGuard then shows a "Switch network" banner after sign-in.
// Applied to every connector instance, including wallets wagmi discovers itself (EIP-6963: MetaMask & co).
const isUserRejection = (e) =>
  e?.code === 4001 || /reject|denied|cancel/i.test(e?.message ?? "");
function makeForgiving(connector) {
  if (connector.__forgiving) return;
  const connect = connector.connect.bind(connector);
  connector.connect = async (params = {}) => {
    try {
      return await connect(params);
    } catch (error) {
      if (!params.chainId || !isUserRejection(error)) throw error;
      return connect({ ...params, chainId: undefined });
    }
  };
  connector.__forgiving = true;
}
wagmiConfig.connectors.forEach(makeForgiving);
wagmiConfig._internal.connectors.subscribe((list) =>
  list.forEach(makeForgiving),
);
