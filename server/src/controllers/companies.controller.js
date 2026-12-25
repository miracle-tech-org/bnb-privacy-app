import { getAddress, isAddress } from 'viem';
import { env } from '../config/env.js';
import { EmployeeLabel } from '../models/EmployeeLabel.js';
import { getCompany } from '../services/payroll.service.js';
import { HttpError } from '../utils/httpError.js';

function parseCompanyId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'Invalid company id');
  return id;
}

// The blockchain decides who owns a company, not our database.
async function requireCompanyOwner(companyId, wallet) {
  const company = await getCompany(companyId);
  if (!company) throw new HttpError(404, 'Company not found');
  if (company.owner.toLowerCase() !== wallet) throw new HttpError(403, 'Only the company owner can do this');
  return company;
}

export async function listLabels(req, res) {
  const companyId = parseCompanyId(req.params.id);
  await requireCompanyOwner(companyId, req.wallet);
  const labels = await EmployeeLabel.find({ chainId: env.chainId, companyId }).select('employee name role -_id');
  res.json(labels);
}

export async function saveLabel(req, res) {
  const companyId = parseCompanyId(req.params.id);
  if (!isAddress(req.params.employee ?? '')) throw new HttpError(400, 'Invalid employee address');
  await requireCompanyOwner(companyId, req.wallet);

  const employee = getAddress(req.params.employee).toLowerCase();
  const label = await EmployeeLabel.findOneAndUpdate(
    { chainId: env.chainId, companyId, employee },
    { $set: { name: req.body?.name ?? '', role: req.body?.role ?? '' } },
    { new: true, upsert: true, runValidators: true },
  ).select('employee name role -_id');
  res.json(label);
}
