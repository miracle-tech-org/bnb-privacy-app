export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? "/api",
  chainId: Number(import.meta.env.VITE_CHAIN_ID ?? 97),
  bscTestnetRpcUrl: import.meta.env.VITE_BSC_TESTNET_RPC_URL || undefined,
  sepoliaRpcUrl: import.meta.env.VITE_SEPOLIA_RPC_URL || undefined,
  localRpcUrl: import.meta.env.VITE_LOCAL_RPC_URL || "http://127.0.0.1:8545",
  // Optional overrides. Normally read from src/contracts/deployments.json (npm run sync-abi)
  tokenAddress: import.meta.env.VITE_TOKEN_ADDRESS || undefined,
  payrollAddress: import.meta.env.VITE_PAYROLL_ADDRESS || undefined,
  walletConnectProjectId:
    import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || undefined,
};
