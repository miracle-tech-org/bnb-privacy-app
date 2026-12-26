import { getAddress, isAddress } from 'viem';
import { PayrollEvent } from '../models/PayrollEvent.js';
import { eventsFilter, syncedEnough } from '../services/events.service.js';
import { HttpError } from '../utils/httpError.js';

function companyId(req) {
  if (!/^\d{1,30}$/.test(req.params.id ?? '')) throw new HttpError(400, 'Invalid company id');
  return req.params.id;
}

/** Payroll runs of a company, newest first. Public on-chain data: dates and who was paid, never amounts. */
export async function listRuns(req, res) {
  const id = companyId(req);
  const base = eventsFilter();
  if (!base) return res.json([]);
  await syncedEnough();
  const runs = await PayrollEvent.find({ ...base, kind: 'run', companyId: id })
    .sort({ blockNumber: -1, logIndex: -1 })
    .limit(200)
    .lean();
  res.json(runs.map((r) => ({ runId: r.runId, from: r.from, to: r.to, hash: r.txHash, time: r.time })));
}

/** Payslips (payment events) of one employee at a company, newest first. */
export async function listPayments(req, res) {
  const id = companyId(req);
  if (!isAddress(req.query.employee ?? '')) throw new HttpError(400, 'Invalid employee address');
  const employee = getAddress(req.query.employee).toLowerCase();
  const base = eventsFilter();
  if (!base) return res.json([]);
  await syncedEnough();
  const paid = await PayrollEvent.find({ ...base, kind: 'paid', companyId: id, employee })
    .sort({ blockNumber: -1, logIndex: -1 })
    .limit(200)
    .lean();
  res.json(paid.map((p) => ({ runId: p.runId, hash: p.txHash, time: p.time })));
}
