// Read-only on-chain checks against ConfidentialPayroll.
// Addresses come from src/contracts/deployments.json (written by `npm run sync-abi` at the repo root),
// or from PAYROLL_ADDRESS to override.
import { readFileSync, statSync } from 'node:fs';
import { getAddress } from 'viem';
import { env } from '../config/env.js';
import { publicClient } from './chain.js';

// Re-read when the file changes, so a redeploy (e.g. after restarting the local chain) is picked up
// without restarting the API.
const deploymentsFile = new URL('../contracts/deployments.json', import.meta.url);
let cached = { mtime: -1, address: undefined };

export function getPayrollAddress() {
  if (env.payrollAddress) return getAddress(env.payrollAddress);
  try {
    const mtime = statSync(deploymentsFile).mtimeMs;
    if (mtime !== cached.mtime) {
      const all = JSON.parse(readFileSync(deploymentsFile, 'utf8'));
      const address = all[String(env.chainId)]?.ConfidentialPayroll;
      cached = { mtime, address: address ? getAddress(address) : undefined };
    }
  } catch {
    cached = { mtime: -1, address: undefined };
  }
  return cached.address;
}

if (!getPayrollAddress()) console.warn(`No ConfidentialPayroll address for chain ${env.chainId}: company routes are disabled`);

const abi = [
  {
    type: 'function',
    name: 'getCompany',
    stateMutability: 'view',
    inputs: [{ name: 'companyId', type: 'uint256' }],
    outputs: [
      {
        name: 'info',
        type: 'tuple',
        components: [
          { name: 'owner', type: 'address' },
          { name: 'auditor', type: 'address' },
          { name: 'name', type: 'string' },
          { name: 'createdAt', type: 'uint64' },
          { name: 'lastRunAt', type: 'uint64' },
          { name: 'runCount', type: 'uint32' },
          { name: 'employeeCount', type: 'uint256' },
        ],
      },
    ],
  },
];

/** The company as stored on-chain: the source of truth for who owns it. */
export async function getCompany(companyId) {
  const payrollAddress = getPayrollAddress();
  if (!payrollAddress) return null;
  const info = await publicClient.readContract({
    address: payrollAddress,
    abi,
    functionName: 'getCompany',
    args: [BigInt(companyId)],
  });
  return info.owner === '0x0000000000000000000000000000000000000000' ? null : info;
}
