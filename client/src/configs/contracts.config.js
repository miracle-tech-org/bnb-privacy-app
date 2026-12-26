import deployments from "contracts/deployments.json";
import tokenAbi from "contracts/abis/ConfidentialToken.json";
import payrollAbi from "contracts/abis/ConfidentialPayroll.json";
import { env } from "configs/env.config";
import { targetChain } from "configs/chains.config";

// Addresses for the chain the app runs on, written by `npm run sync-abi` after each deploy.
const deployed = deployments[String(targetChain.id)] ?? {};

export const TOKEN = env.tokenAddress ?? deployed.ConfidentialToken;
export const PAYROLL = env.payrollAddress ?? deployed.ConfidentialPayroll;
/** Read event history from the deployment block (public RPCs refuse scans from block 0). */
export const FROM_BLOCK = BigInt(deployed.fromBlock ?? 0);
export const isDeployed = Boolean(TOKEN && PAYROLL);

export const DECIMALS = 6;
/** Employees paid per transaction. Measured: ~13 fit in Zama's per-transaction FHE limit, 10 leaves headroom. */
export const PAYROLL_BATCH = 10;

export { tokenAbi, payrollAbi };
