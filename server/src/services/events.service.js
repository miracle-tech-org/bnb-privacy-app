// Event indexer: copies ConfidentialPayroll's public PayrollRun and EmployeePaid events into MongoDB.
//
// Why: free BSC testnet RPCs refuse eth_getLogs (BNB Chain's own endpoints) or cap it at 10,000 blocks
// (PublicNode). BSC makes a block about every half second, so a browser scanning from the deploy block
// would soon need hundreds of requests. The server reads new blocks in small chunks, once, for everyone.
import { readFileSync } from 'node:fs';
import mongoose from 'mongoose';
import { createPublicClient, http, parseAbi } from 'viem';
import { env } from '../config/env.js';
import { chain, publicClient } from './chain.js';
import { getPayrollAddress } from './payroll.service.js';
import { IndexerState, PayrollEvent } from '../models/PayrollEvent.js';

const events = parseAbi([
  'event PayrollRun(uint256 indexed companyId, uint32 indexed runId, uint256 from, uint256 to)',
  'event EmployeePaid(uint256 indexed companyId, uint32 indexed runId, address indexed employee)',
]);

// A logs-capable RPC (see LOGS_RPC_URL in .env.example); the main client otherwise
const logsClient = env.logsRpcUrl ? createPublicClient({ chain, transport: http(env.logsRpcUrl) }) : publicClient;
const CHUNK = BigInt(env.logsChunk);

const deploymentsFile = new URL('../contracts/deployments.json', import.meta.url);
function deployBlock() {
  try {
    const all = JSON.parse(readFileSync(deploymentsFile, 'utf8'));
    return Number(all[String(env.chainId)]?.fromBlock ?? 0);
  } catch {
    return 0;
  }
}

async function reset(key) {
  await PayrollEvent.deleteMany(key);
  return IndexerState.findOneAndUpdate(
    key,
    { nextBlock: deployBlock(), $unset: { lastHash: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
}

async function syncOnce() {
  const address = getPayrollAddress();
  if (!address || mongoose.connection.readyState !== 1) return;
  const key = { chainId: env.chainId, payroll: address.toLowerCase() };

  let state = (await IndexerState.findOne(key)) ?? (await reset(key));
  // cacheTime 0: viem otherwise reuses a block number up to 4s old and would miss the newest block
  const latest = await logsClient.getBlockNumber({ cacheTime: 0 });

  // A restarted local chain reuses the same contract address but has new blocks: start over.
  if (state.lastHash) {
    const last = BigInt(state.nextBlock - 1);
    const block = last <= latest ? await logsClient.getBlock({ blockNumber: last }).catch(() => null) : null;
    if (block?.hash !== state.lastHash) state = await reset(key);
  }

  for (let start = BigInt(state.nextBlock); start <= latest; start += CHUNK) {
    const end = start + CHUNK - 1n < latest ? start + CHUNK - 1n : latest;
    const logs = await logsClient.getContractEvents({ address, abi: events, fromBlock: start, toBlock: end });

    const blockNumbers = [...new Set(logs.map((l) => l.blockNumber)), end];
    const blocks = await Promise.all(blockNumbers.map((n) => logsClient.getBlock({ blockNumber: n })));
    const time = Object.fromEntries(blocks.map((b) => [String(b.number), Number(b.timestamp)]));

    if (logs.length) {
      await PayrollEvent.bulkWrite(
        logs.map((l) => ({
          updateOne: {
            filter: { ...key, txHash: l.transactionHash.toLowerCase(), logIndex: l.logIndex },
            update: {
              $set: {
                kind: l.eventName === 'PayrollRun' ? 'run' : 'paid',
                companyId: String(l.args.companyId),
                runId: Number(l.args.runId),
                employee: l.args.employee?.toLowerCase(),
                from: l.args.from === undefined ? undefined : Number(l.args.from),
                to: l.args.to === undefined ? undefined : Number(l.args.to),
                blockNumber: Number(l.blockNumber),
                time: time[String(l.blockNumber)],
              },
            },
            upsert: true,
          },
        })),
      );
    }
    state = await IndexerState.findOneAndUpdate(
      key,
      { nextBlock: Number(end) + 1, lastHash: blocks.find((b) => b.number === end).hash },
      { returnDocument: 'after' },
    );
  }
}

// One sync at a time; callers arriving meanwhile share it.
let running = null;
export function syncEvents() {
  running ??= syncOnce()
    .catch((err) => console.error(`Event indexer: ${err.shortMessage ?? err.message}`))
    .finally(() => {
      running = null;
    });
  return running;
}

/**
 * Catch up (briefly) before answering, so a payroll run shows up right after its transaction.
 * A sync already running may have read the chain before that transaction's block, so wait for it
 * and then for one that starts after this request.
 */
export async function syncedEnough(maxWaitMs = 5000) {
  const fresh = (async () => {
    if (running) await running;
    await syncEvents();
  })();
  await Promise.race([fresh, new Promise((r) => setTimeout(r, maxWaitMs))]);
}

export function startEventIndexer() {
  const everyMs = env.chainId === 31337 ? 2000 : 15000;
  syncEvents();
  return setInterval(syncEvents, everyMs).unref();
}

export function eventsFilter() {
  const address = getPayrollAddress();
  return address ? { chainId: env.chainId, payroll: address.toLowerCase() } : null;
}
