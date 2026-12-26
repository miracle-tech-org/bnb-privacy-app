import { useState } from 'react'
import { useAccount, useConfig, usePublicClient, useReadContract, useReadContracts } from 'wagmi'
import { getWalletClient } from 'wagmi/actions'
import { targetChain } from '../config/chains.js'
import { PAYROLL, TOKEN, payrollAbi } from '../config/contracts.js'
import { decryptHandles } from '../lib/fhevm.js'
import { friendlyError } from '../lib/errors.js'
import { ensureChain } from '../lib/wallet.js'
import { formatDate } from '../lib/format.js'
import { useAutoReveal, useDecrypt } from '../providers/DecryptProvider.jsx'
import { Address, Card, DecryptError, Hidden, RequireWallet, RevealButton, Secret, Stat } from '../components/ui.jsx'

const chainId = targetChain.id
const payroll = { address: PAYROLL, abi: payrollAbi, chainId }

export function Auditor() {
  const { address } = useAccount()
  return (
    <RequireWallet role="Auditor">
      <AuditorHome key={address} address={address} />
    </RequireWallet>
  )
}

function AuditorHome({ address }) {
  const { reveal } = useDecrypt()
  const ids = useReadContract({ ...payroll, functionName: 'companiesAudited', args: [address] })
  const list = [...new Set((ids.data ?? []).map(String))].map(BigInt)
  const companies = useReadContracts({ contracts: list.map((id) => ({ ...payroll, functionName: 'getCompany', args: [id] })) })
  const totals = useReadContracts({ contracts: list.map((id) => ({ ...payroll, functionName: 'getTotals', args: [id] })) })
  useAutoReveal(PAYROLL, (totals.data ?? []).flatMap((t) => t.result ?? []))

  // Only companies where this wallet is still the auditor
  const rows = list
    .map((id, i) => ({ id, company: companies.data?.[i]?.result, totals: totals.data?.[i]?.result }))
    .filter((r) => r.company && r.company.auditor.toLowerCase() === address.toLowerCase())

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Audit</h1>
          <p className="muted small">
            You can verify payroll totals. Individual salaries stay private, even from you: that's enforced by the
            contract, not by this website.
          </p>
        </div>
        <RevealButton
          onReveal={() => reveal(PAYROLL, rows.flatMap((r) => r.totals ?? []))}
          label="Reveal totals"
          ready={rows.length > 0 && rows.every((r) => r.totals)}
        />
      </div>
      <DecryptError />

      {!rows.length && !ids.isLoading && (
        <Card title="No companies to audit">
          <p>Ask the employer to set your address as their auditor:</p>
          <Address value={address} />
        </Card>
      )}

      {rows.map((r) => (
        <AuditedCompany key={String(r.id)} {...r} />
      ))}
    </div>
  )
}

function AuditedCompany({ id, company, totals }) {
  const [totalSalaries, totalPaid] = totals ?? []
  const staff = useReadContract({ ...payroll, functionName: 'getStaff', args: [id] })
  return (
    <Card title={company.name} testId="audited-company">
      <div className="stats">
        <Stat label="Payroll per period">
          <Secret handle={totalSalaries} testId="audit-total" />
        </Stat>
        <Stat label="Paid so far">
          <Secret handle={totalPaid} testId="audit-paid" />
        </Stat>
        <Stat label="Employees">{String(company.employeeCount)}</Stat>
        <Stat label="Payroll runs" hint={`Last: ${formatDate(company.lastRunAt)}`}>
          {company.runCount}
        </Stat>
      </div>
      <h3>Individual salaries</h3>
      <ul className="plain-list">
        {(staff.data ?? []).map((who) => (
          <li key={who}>
            <Address value={who} /> <Hidden reason="Auditors can verify totals only" />
          </li>
        ))}
      </ul>
      {staff.data?.length > 0 && <TryDecrypt companyId={id} employee={staff.data[0]} />}
    </Card>
  )
}

/** Proves the privacy rule live: ask Zama to decrypt one salary as the auditor, and show the refusal. */
function TryDecrypt({ companyId, employee }) {
  const { address } = useAccount()
  const config = useConfig()
  const publicClient = usePublicClient({ chainId })
  const emp = useReadContract({ ...payroll, functionName: 'getEmployee', args: [companyId, employee] })
  const [result, setResult] = useState(null)

  async function attempt() {
    setResult({ status: 'pending' })
    try {
      await ensureChain(config)
      const walletClient = await getWalletClient(config, { chainId, account: address })
      await decryptHandles({
        publicClient,
        walletClient,
        contractAddress: PAYROLL,
        handles: [emp.data.salary],
        permitContracts: [TOKEN, PAYROLL],
      })
      setResult({ status: 'leak', text: 'Decrypted. This should never happen: report it.' })
    } catch (e) {
      setResult({ status: 'refused', text: friendlyError(e) })
    }
  }

  return (
    <div className="try-decrypt">
      <button className="secondary" onClick={attempt} disabled={!emp.data || result?.status === 'pending'} data-testid="try-decrypt">
        Try to decrypt one salary anyway
      </button>
      {result?.status === 'refused' && (
        <p className="success" data-testid="try-decrypt-result">
          ✓ Refused by Zama's access control, as designed. ({result.text})
        </p>
      )}
      {result?.status === 'leak' && <p className="error">{result.text}</p>}
    </div>
  )
}
