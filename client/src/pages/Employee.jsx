import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAccount, usePublicClient, useReadContract, useReadContracts } from 'wagmi'
import { zeroHash } from 'viem'
import { targetChain } from '../config/chains.js'
import { FROM_BLOCK, PAYROLL, TOKEN, payrollAbi, tokenAbi } from '../config/contracts.js'
import { formatDate } from '../lib/format.js'
import { useAutoReveal, useDecrypt } from '../providers/DecryptProvider.jsx'
import { Address, Card, DecryptError, RequireWallet, RevealButton, Secret, Stat } from '../components/ui.jsx'

const chainId = targetChain.id
const payroll = { address: PAYROLL, abi: payrollAbi, chainId }

export function Employee() {
  const { address } = useAccount()
  return (
    <RequireWallet role="Employee">
      <EmployeeHome key={address} address={address} />
    </RequireWallet>
  )
}

function EmployeeHome({ address }) {
  const { reveal } = useDecrypt()
  const ids = useReadContract({ ...payroll, functionName: 'companiesEmploying', args: [address] })
  const list = ids.data ?? []
  const companies = useReadContracts({ contracts: list.map((id) => ({ ...payroll, functionName: 'getCompany', args: [id] })) })
  const jobs = useReadContracts({
    contracts: list.map((id) => ({ ...payroll, functionName: 'getEmployee', args: [id, address] })),
  })
  const balance = useReadContract({ address: TOKEN, abi: tokenAbi, functionName: 'balanceOf', args: [address], chainId })
  useAutoReveal(PAYROLL, (jobs.data ?? []).flatMap((j) => [j.result?.salary, j.result?.lastPayslip]))
  useAutoReveal(TOKEN, [balance.data])

  const rows = list.map((id, i) => ({ id, company: companies.data?.[i]?.result, job: jobs.data?.[i]?.result }))

  async function revealAll() {
    const handles = rows.flatMap((r) => [r.job?.salary, r.job?.lastPayslip])
    const ok = await reveal(PAYROLL, handles)
    if (ok) await reveal(TOKEN, [balance.data])
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>My pay</h1>
          <p className="muted small">
            Only you (and your employer) can decrypt your salary. Co-workers, auditors and the public can't.
          </p>
        </div>
        <RevealButton
          onReveal={revealAll}
          label="Reveal my pay"
          ready={Boolean(balance.data) && !ids.isLoading && rows.every((r) => r.job)}
        />
      </div>
      <DecryptError />

      <div className="stats">
        <Stat label="Wallet balance" hint={<Link to="/wallet">Send or manage →</Link>}>
          <Secret handle={balance.data} testId="my-balance" />
        </Stat>
        <Stat label="Employers" hint="Public">
          {rows.filter((r) => r.job?.active).length}
        </Stat>
      </div>

      {!rows.length && !ids.isLoading && (
        <Card title="You are not on a payroll yet">
          <p>Share your wallet address with your employer:</p>
          <p>
            <Address value={address} />
          </p>
        </Card>
      )}

      {rows.map((r) => (
        <Job key={String(r.id)} {...r} address={address} />
      ))}
    </div>
  )
}

function Job({ id, company, job, address }) {
  const publicClient = usePublicClient({ chainId })
  const payments = useQuery({
    queryKey: ['payments', String(id), address],
    queryFn: async () => {
      const logs = await publicClient.getContractEvents({
        ...payroll,
        eventName: 'EmployeePaid',
        args: { companyId: id, employee: address },
        fromBlock: FROM_BLOCK,
      })
      const blocks = await Promise.all(logs.map((l) => publicClient.getBlock({ blockNumber: l.blockNumber })))
      return logs.map((l, i) => ({ runId: l.args.runId, hash: l.transactionHash, time: blocks[i].timestamp })).reverse()
    },
  })
  if (!company || !job) return null

  return (
    <Card
      title={company.name}
      actions={<span className={`badge ${job.active ? 'badge-ok' : ''}`}>{job.active ? 'Employed' : 'Left'}</span>}
      testId="job"
    >
      <div className="stats">
        <Stat label="Salary per period">
          <Secret handle={job.salary} testId="my-salary" />
        </Stat>
        <Stat label="Last payslip" hint={formatDate(job.lastPaidAt)}>
          <Secret handle={job.lastPayslip !== zeroHash ? job.lastPayslip : null} testId="my-payslip" />
        </Stat>
        <Stat label="Employer">
          <Address value={company.owner} />
        </Stat>
      </div>
      <h3>Payments</h3>
      {!payments.data?.length ? (
        <p className="muted small">No payments yet.</p>
      ) : (
        <ul className="plain-list">
          {payments.data.map((p) => (
            <li key={p.hash}>
              Payroll run #{p.runId} · {formatDate(p.time)} · <code>{p.hash.slice(0, 10)}…</code>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
