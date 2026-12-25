// Read-only on-chain checks against ConfidentialPayroll.
// Addresses come from src/contracts/deployments.json (written by `npm run sync-abi` at the repo root),
// or from PAYROLL_ADDRESS to override.
import { readFileSync } from 'node:fs';
import { getAddress } from 'viem';
import { env } from '../config/env.js';
import { publicClient } from './chain.js';

function loadPayrollAddress() {
  if (env.payrollAddress) return getAddress(env.payrollAddress);
  try {
    const all = JSON.parse(readFileSync(new URL('../contracts/deployments.json', import.meta.url), 'utf8'));
    const address = all[String(env.chainId)]?.ConfidentialPayroll;
    return address ? getAddress(address) : undefined;
  } catch {
    return undefined;
  }
}

export const payrollAddress = loadPayrollAddress();
if (!payrollAddress) console.warn(`No ConfidentialPayroll address for chain ${env.chainId}: company routes are disabled`);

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
  if (!payrollAddress) return null;
  const info = await publicClient.readContract({
    address: payrollAddress,
    abi,
    functionName: 'getCompany',
    args: [BigInt(companyId)],
  });
  return info.owner === '0x0000000000000000000000000000000000000000' ? null : info;
}
