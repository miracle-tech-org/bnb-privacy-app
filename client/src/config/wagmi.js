import { connectorsForWallets } from '@rainbow-me/rainbowkit'
import {
  binanceWallet,
  injectedWallet,
  metaMaskWallet,
  okxWallet,
  rabbyWallet,
  trustWallet,
  walletConnectWallet,
} from '@rainbow-me/rainbowkit/wallets'
import { createConfig, http } from 'wagmi'
import { bscTestnet, hardhat } from 'wagmi/chains'
import { env } from './env.js'
import { targetChain } from './chains.js'

// Mobile wallets and QR codes need a free WalletConnect (Reown) project ID: https://cloud.reown.com
// Without one, only browser-extension wallets are offered.
const walletGroups = env.walletConnectProjectId
  ? [
      { groupName: 'Popular on BNB Chain', wallets: [metaMaskWallet, binanceWallet, trustWallet, okxWallet] },
      { groupName: 'More', wallets: [rabbyWallet, walletConnectWallet, injectedWallet] },
    ]
  : [{ groupName: 'Browser wallets', wallets: [injectedWallet] }]

if (!env.walletConnectProjectId) {
  console.warn('VITE_WALLETCONNECT_PROJECT_ID is empty: only browser-extension wallets are available.')
}

const connectors = connectorsForWallets(walletGroups, {
  appName: 'BNB Privacy App',
  projectId: env.walletConnectProjectId ?? 'not-set',
})

// Only the chain the app targets (VITE_CHAIN_ID). Wallets on any other network get a "Wrong network" button.
export const wagmiConfig = createConfig({
  connectors,
  chains: [targetChain],
  transports: {
    [bscTestnet.id]: http(env.bscTestnetRpcUrl),
    [hardhat.id]: http(env.localRpcUrl),
  },
})
