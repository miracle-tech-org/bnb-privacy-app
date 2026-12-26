// Reads settings from process.env (loaded from .env by `node --env-file`).
// Everything the server needs lives here, so other files never touch process.env directly.

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name} (see server/.env.example)`);
  return value;
}

const nodeEnv = process.env.NODE_ENV ?? 'development';

// One or more allowed web app origins, comma-separated (used by CORS and wallet sign-in)
const clientOrigins = (process.env.CLIENT_ORIGIN ?? 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT ?? 5000),
  host: process.env.HOST || undefined, // undefined = all interfaces (fine for local dev)
  nodeEnv,
  mongodbUri: required('MONGODB_URI'),
  clientOrigins,
  chainId: Number(process.env.CHAIN_ID ?? 97),
  rpcUrl: process.env.RPC_URL || undefined, // falls back to viem's default RPC for CHAIN_ID
  // RPC for reading contract events (eth_getLogs). BNB Chain's public testnet RPCs refuse it, so chain 97
  // defaults to PublicNode. LOGS_CHUNK must stay under the provider's block-range cap (PublicNode: 10,000).
  logsRpcUrl:
    process.env.LOGS_RPC_URL ||
    (Number(process.env.CHAIN_ID ?? 97) === 97 ? 'https://bsc-testnet-rpc.publicnode.com' : undefined),
  logsChunk: Number(process.env.LOGS_CHUNK ?? 5000),
  trustProxy: process.env.TRUST_PROXY === '1',

  // Signs session tokens. Required in production; in development a random one is made at startup.
  sessionSecret: nodeEnv === 'production' ? required('SESSION_SECRET') : process.env.SESSION_SECRET || undefined,
  // Optional override; normally read from src/contracts/deployments.json
  payrollAddress: process.env.PAYROLL_ADDRESS || undefined,

  faucet: {
    privateKey: process.env.FAUCET_PRIVATE_KEY || undefined, // faucet is disabled when empty
    amount: process.env.FAUCET_AMOUNT ?? '0.005', // in the chain's native coin
    minBalance: process.env.FAUCET_MIN_BALANCE ?? '0.002',
    cooldownHours: Number(process.env.FAUCET_COOLDOWN_HOURS ?? 24),
    dailyCap: Number(process.env.FAUCET_DAILY_CAP ?? 200),
  },
};
