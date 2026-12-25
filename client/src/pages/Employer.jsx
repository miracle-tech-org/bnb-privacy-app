import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAccount, useBalance, usePublicClient, useReadContract, useReadContracts, useWriteContract } from 'wagmi'
import { isAddress, formatEther, zeroAddress, zeroHash } from 'viem'
import { targetChain } from '../config/chains.js'
import { FROM_BLOCK, PAYROLL, PAYROLL_BATCH, TOKEN, payrollAbi, tokenAbi } from '../config/contracts.js'
import { api } from '../lib/api.js'
import { encryptUint64 } from '../lib/fhevm.js'
import { formatDate, parseAmount, shortAddress } from '../lib/format.js'
import { useAutoReveal, useDecrypt } from '../providers/DecryptProvider.jsx'
import { useTx } from '../providers/TxProvider.jsx'
import { Address, Card, DecryptError, RequireWallet, RevealButton, Secret, Stat } from '../components/ui.jsx'

const chainId = targetChain.id
const payroll = { address: PAYROLL, abi: payrollAbi, chainId }
const token = { address: TOKEN, abi: tokenAbi, chainId }
const ONE_YEAR = 365 * 24 * 60 * 60

export function Employer() {
  const { address } = useAccount()
  return (
    <RequireWallet role="Employer">
      <EmployerHome key={address} address={address} />
    </RequireWallet>
  )
}

function EmployerHome({ address }) {
  const owned = useReadContract({ ...payroll, functionName: 'companiesOwnedBy', args: [address] })
  const [selected, setSelected] = useState(null)
  const [creating, setCreating] = useState(false)
  const ids = owned.data ?? []

  if (owned.isLoading) return <p className="muted">Loading your companies…</p>
  if (!ids.length || creating)
    return <CreateCompany onCreated={() => setCreating(false)} onCancel={ids.length ? () => setCreating(false) : null} />

  const companyId = selected ?? ids[ids.length - 1]
  return (
    <>
      {ids.length > 1 && (
        <div className="company-switch">
          <label className="muted small">Company</label>
          <select value={String(companyId)} onChange={(e) => setSelected(BigInt(e.target.value))}>
            {ids.map((id) => (
              <CompanyOption key={String(id)} id={id} />
            ))}
          </select>
        </div>
      )}
      <CompanyDashboard key={String(companyId)} companyId={companyId} address={address} onNew={() => setCreating(true)} />
    </>
  )
}

function CompanyOption({ id }) {
  const c = useReadContract({ ...payroll, functionName: 'getCompany', args: [id] })
  return <option value={String(id)}>{c.data?.name ?? `Company #${id}`}</option>
}

function CreateCompany({ onCreated, onCancel }) {
  const { run } = useTx()
  const { writeContractAsync } = useWriteContract()
  const [name, setName] = useState('')

  async function submit(e) {
    e.preventDefault()
    const receipt = await run({
      title: `Create ${name}`,
      action: 'create-company',
      send: () => writeContractAsync({ ...payroll, functionName: 'createCompany', args: [name.trim()] }),
    })
    if (receipt) onCreated()
  }

  return (
    <Card title="Create your company" testId="create-company">
      <p className="muted">
        The company name and your wallet address are public. Salaries, payslips and totals will be encrypted.
      </p>
      <form className="row-form" onSubmit={submit}>
        <input placeholder="Company name" value={name} maxLength={64} onChange={(e) => setName(e.target.value)} required />
        <button type="submit" disabled={!name.trim()}>
          Create company
        </button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
      </form>
    </Card>
  )
}

// ======================================================================== dashboard

function CompanyDashboard({ companyId, address, onNew }) {
  const { reveal } = useDecrypt()
  const company = useReadContract({ ...payroll, functionName: 'getCompany', args: [companyId] })
  const staff = useReadContract({ ...payroll, functionName: 'getStaff', args: [companyId] })
  const list = staff.data ?? []
  const employees = useReadContracts({
    contracts: list.map((e) => ({ ...payroll, functionName: 'getEmployee', args: [companyId, e] })),
  })
  const totals = useReadContract({ ...payroll, functionName: 'getTotals', args: [companyId] })
  const treasury = useReadContract({ ...token, functionName: 'balanceOf', args: [address] })
  const operatorUntil = useReadContract({ ...token, functionName: 'operatorUntil', args: [address, PAYROLL] })
  const gas = useBalance({ address, chainId })
  const labels = useQuery({ queryKey: ['labels', String(companyId)], queryFn: () => api.labels(companyId) })
  useAutoReveal(PAYROLL, [...(totals.data ?? []), ...(employees.data ?? []).flatMap((e) => [e.result?.salary, e.result?.lastPayslip])])
  useAutoReveal(TOKEN, [treasury.data])

  const c = company.data
  if (!c) return <p className="muted">Loading company…</p>

  const rows = list.map((who, i) => ({
    address: who,
    ...(employees.data?.[i]?.result ?? {}),
    label: labels.data?.find((l) => l.employee === who.toLowerCase()),
  }))
  const [totalSalaries, totalPaid] = totals.data ?? []
  const authorized = Number(operatorUntil.data ?? 0) > Date.now() / 1000
  const funded = treasury.data && treasury.data !== zeroHash
  const hasGas = gas.data && Number(formatEther(gas.data.value)) >= 0.002

  async function revealAll() {
    const handles = [totalSalaries, totalPaid, ...rows.flatMap((r) => [r.salary, r.lastPayslip])]
    const ok = await reveal(PAYROLL, handles)
    if (ok) await reveal(TOKEN, [treasury.data])
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1 data-testid="company-name">{c.name}</h1>
          <p className="muted small">
            Company #{String(companyId)} · created {formatDate(c.createdAt)} ·{' '}
            <button className="link" onClick={onNew}>
              + New company
            </button>
          </p>
        </div>
        <RevealButton onReveal={revealAll} ready={Boolean(totals.data && treasury.data) && rows.every((r) => r.salary)} />
      </div>
      <DecryptError />

      <div className="stats">
        <Stat label="Employees" hint="Public">
          {String(c.employeeCount)}
        </Stat>
        <Stat label="Payroll per period" hint="You and your auditor">
          <Secret handle={totalSalaries} testId="total-salaries" />
        </Stat>
        <Stat label="Paid so far" hint="You and your auditor">
          <Secret handle={totalPaid} testId="total-paid" />
        </Stat>
        <Stat label="Treasury" hint="Your cUSD balance, only you">
          <Secret handle={treasury.data} testId="treasury" />
        </Stat>
      </div>

      <SetupChecklist
        steps={[
          { done: hasGas, title: 'Gas for transactions', body: <Link to="/wallet">Get free gas on the Wallet page</Link> },
          { done: funded, title: 'Fund your treasury', body: <ClaimTokens /> },
          { done: authorized, title: 'Authorize the payroll contract', body: <Authorize /> },
          { done: rows.length > 0, title: 'Add employees', body: 'Use the form below.' },
          { done: c.auditor !== zeroAddress, title: 'Add an auditor (optional)', body: 'See the Auditor section below.' },
        ]}
      />

      <Card title="Employees" testId="employees">
        {rows.length === 0 ? (
          <p className="muted">No employees yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Salary per period</th>
                <th>Last payslip</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <EmployeeRow key={r.address} companyId={companyId} employee={r} />
              ))}
            </tbody>
          </table>
        )}
        <AddEmployee companyId={companyId} address={address} />
      </Card>

      <RunPayroll companyId={companyId} staffCount={rows.length} authorized={authorized} lastRunAt={c.lastRunAt} runCount={c.runCount} />

      <AuditorSettings companyId={companyId} current={c.auditor} />

      <PayrollHistory companyId={companyId} />
    </div>
  )
}

function SetupChecklist({ steps }) {
  const done = steps.filter((s) => s.done).length
  const [open, setOpen] = useState(done < steps.length)
  return (
    <Card
      title={`Setup ${done}/${steps.length}`}
      actions={
        <button className="link" onClick={() => setOpen(!open)}>
          {open ? 'Hide' : 'Show'}
        </button>
      }
      testId="setup"
    >
      {open && (
        <ol className="checklist">
          {steps.map((s) => (
            <li key={s.title} className={s.done ? 'done' : ''}>
              <span className="check">{s.done ? '✓' : ''}</span>
              <div>
                <strong>{s.title}</strong>
                {!s.done && <div className="small">{s.body}</div>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function ClaimTokens() {
  const { run } = useTx()
  const { writeContractAsync } = useWriteContract()
  return (
    <button
      className="small-btn"
      onClick={() =>
        run({ title: 'Get 10,000 test cUSD', action: 'claim', send: () => writeContractAsync({ ...token, functionName: 'claim' }) })
      }
    >
      Get 10,000 test cUSD
    </button>
  )
}

function Authorize() {
  const { run } = useTx()
  const { writeContractAsync } = useWriteContract()
  return (
    <>
      <p className="small muted">Lets the payroll contract pay your staff from your cUSD balance, for one year. You can revoke it any time.</p>
      <button
        className="small-btn"
        onClick={() =>
          run({
            title: 'Authorize payroll contract',
            action: 'authorize-payroll',
            send: () =>
              writeContractAsync({
                ...token,
                functionName: 'setOperator',
                args: [PAYROLL, Math.floor(Date.now() / 1000) + ONE_YEAR],
              }),
          })
        }
      >
        Authorize payroll
      </button>
    </>
  )
}

// ======================================================================== employees

function EmployeeRow({ companyId, employee }) {
  const { run } = useTx()
  const { address } = useAccount()
  const publicClient = usePublicClient({ chainId })
  const { writeContractAsync } = useWriteContract()
  const [editing, setEditing] = useState(false)
  const [salary, setSalary] = useState('')
  const [error, setError] = useState(null)

  async function updateSalary(e) {
    e.preventDefault()
    let value
    try {
      value = parseAmount(salary)
    } catch (err) {
      return setError(err.message)
    }
    setError(null)
    const receipt = await run({
      title: 'Update salary',
      action: 'update-salary',
      send: async (step) => {
        step('Encrypting the new salary in your browser…')
        const enc = await encryptUint64({ publicClient, value, contractAddress: PAYROLL, userAddress: address })
        step('Confirm in your wallet…')
        return writeContractAsync({
          ...payroll,
          functionName: 'updateSalary',
          args: [companyId, employee.address, enc.handle, enc.inputProof],
        })
      },
    })
    if (receipt) {
      setEditing(false)
      setSalary('')
    }
  }

  function remove() {
    if (!window.confirm(`Remove ${employee.label?.name || shortAddress(employee.address)} from the payroll?`)) return
    run({
      title: 'Remove employee',
      action: 'remove-employee',
      send: () => writeContractAsync({ ...payroll, functionName: 'removeEmployee', args: [companyId, employee.address] }),
    })
  }

  return (
    <>
      <tr data-testid="employee-row">
        <td>
          <div className="person">
            <strong>{employee.label?.name || 'Unnamed'}</strong>
            {employee.label?.role && <span className="muted small">{employee.label.role}</span>}
          </div>
          <Address value={employee.address} />
        </td>
        <td>
          <Secret handle={employee.salary} testId="row-salary" />
        </td>
        <td>
          <Secret handle={employee.lastPayslip !== zeroHash ? employee.lastPayslip : null} testId="row-payslip" />
          <div className="muted small">{formatDate(employee.lastPaidAt)}</div>
        </td>
        <td className="actions">
          <button className="link" onClick={() => setEditing(!editing)}>
            Edit salary
          </button>
          <button className="link danger" onClick={remove}>
            Remove
          </button>
        </td>
      </tr>
      {editing && (
        <tr>
          <td colSpan={4}>
            <form className="row-form" onSubmit={updateSalary}>
              <input placeholder="New salary (cUSD)" inputMode="decimal" value={salary} onChange={(e) => setSalary(e.target.value)} />
              <button type="submit">Save encrypted salary</button>
              <button type="button" className="secondary" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </form>
            {error && <p className="error">{error}</p>}
          </td>
        </tr>
      )}
    </>
  )
}

function AddEmployee({ companyId, address }) {
  const { run } = useTx()
  const queryClient = useQueryClient()
  const publicClient = usePublicClient({ chainId })
  const { writeContractAsync } = useWriteContract()
  const [form, setForm] = useState({ who: '', name: '', role: '', salary: '' })
  const [error, setError] = useState(null)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    const who = form.who.trim()
    if (!isAddress(who)) return setError('Enter a valid wallet address (0x…).')
    if (who.toLowerCase() === address.toLowerCase()) return setError('You cannot employ yourself.')
    let value
    try {
      value = parseAmount(form.salary)
    } catch (err) {
      return setError(err.message)
    }
    setError(null)

    const receipt = await run({
      title: `Add ${form.name || shortAddress(who)}`,
      action: 'add-employee',
      send: async (step) => {
        step('Encrypting the salary in your browser…')
        const enc = await encryptUint64({ publicClient, value, contractAddress: PAYROLL, userAddress: address })
        step('Confirm in your wallet…')
        return writeContractAsync({ ...payroll, functionName: 'addEmployee', args: [companyId, who, enc.handle, enc.inputProof] })
      },
    })
    if (receipt) {
      // Name and role are private notes for you, stored off-chain (never the salary)
      if (form.name || form.role) {
        await api.saveLabel(companyId, who, { name: form.name, role: form.role }).catch(() => {})
        queryClient.invalidateQueries({ queryKey: ['labels', String(companyId)] })
      }
      setForm({ who: '', name: '', role: '', salary: '' })
    }
  }

  return (
    <form className="add-employee" onSubmit={submit} data-testid="add-employee">
      <h3>Add an employee</h3>
      <input placeholder="Wallet address 0x…" value={form.who} onChange={set('who')} />
      <input placeholder="Name (private note)" value={form.name} onChange={set('name')} maxLength={64} />
      <input placeholder="Role (private note)" value={form.role} onChange={set('role')} maxLength={64} />
      <input placeholder="Salary per period (cUSD)" inputMode="decimal" value={form.salary} onChange={set('salary')} />
      <button type="submit">Add with encrypted salary</button>
      <p className="small muted">
        The salary is encrypted in your browser before it leaves this page. Only you and this employee can ever decrypt it.
      </p>
      {error && <p className="error">{error}</p>}
    </form>
  )
}

// ======================================================================== payroll

function RunPayroll({ companyId, staffCount, authorized, lastRunAt, runCount }) {
  const { run } = useTx()
  const { writeContractAsync } = useWriteContract()
  const [progress, setProgress] = useState(null)
  const batches = Math.ceil(staffCount / PAYROLL_BATCH)

  async function runAll() {
    for (let b = 0; b < batches; b++) {
      const from = b * PAYROLL_BATCH
      const to = Math.min(staffCount, from + PAYROLL_BATCH)
      setProgress(`Batch ${b + 1} of ${batches}`)
      const receipt = await run({
        title: batches > 1 ? `Run payroll (batch ${b + 1}/${batches})` : 'Run payroll',
        action: 'run-payroll',
        send: () => writeContractAsync({ ...payroll, functionName: 'runPayroll', args: [companyId, BigInt(from), BigInt(to)] }),
      })
      if (!receipt) break
    }
    setProgress(null)
  }

  return (
    <Card title="Run payroll" testId="run-payroll">
      <p>
        Pays every employee their encrypted salary from your treasury in {batches > 1 ? `${batches} transactions` : 'one transaction'}.
        Nobody watching the chain learns any amount. If your treasury runs short, the people it can't cover receive 0 and
        nothing is revealed.
      </p>
      <p className="muted small">
        Runs so far: {runCount} · last run: {formatDate(lastRunAt)}
      </p>
      {!authorized && <p className="warn">Authorize the payroll contract first (setup step 3).</p>}
      <button onClick={runAll} disabled={!staffCount || !!progress || !authorized} data-testid="run-payroll-btn">
        {progress ?? `Pay ${staffCount} employee${staffCount === 1 ? '' : 's'}`}
      </button>
    </Card>
  )
}

function AuditorSettings({ companyId, current }) {
  const { run } = useTx()
  const { writeContractAsync } = useWriteContract()
  const [who, setWho] = useState('')
  const hasAuditor = current && current !== zeroAddress

  function save(addr) {
    run({
      title: addr === zeroAddress ? 'Remove auditor' : 'Set auditor',
      action: 'set-auditor',
      send: () => writeContractAsync({ ...payroll, functionName: 'setAuditor', args: [companyId, addr] }),
    }).then((r) => r && setWho(''))
  }

  return (
    <Card title="Auditor" testId="auditor-settings">
      <p className="muted">
        An auditor can decrypt the <strong>totals</strong> (payroll per period and total paid), never an individual salary.
      </p>
      {hasAuditor ? (
        <p>
          Current auditor: <Address value={current} />{' '}
          <button className="link danger" onClick={() => save(zeroAddress)}>
            Remove
          </button>
        </p>
      ) : (
        <p className="muted small">No auditor yet.</p>
      )}
      <form
        className="row-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (isAddress(who.trim())) save(who.trim())
        }}
      >
        <input placeholder="Auditor wallet address 0x…" value={who} onChange={(e) => setWho(e.target.value)} />
        <button type="submit" disabled={!isAddress(who.trim())}>
          {hasAuditor ? 'Change auditor' : 'Set auditor'}
        </button>
      </form>
    </Card>
  )
}

function PayrollHistory({ companyId }) {
  const publicClient = usePublicClient({ chainId })
  const history = useQuery({
    queryKey: ['payroll-history', String(companyId)],
    queryFn: async () => {
      const logs = await publicClient.getContractEvents({
        ...payroll,
        eventName: 'PayrollRun',
        args: { companyId },
        fromBlock: FROM_BLOCK,
      })
      const blocks = await Promise.all(
        [...new Set(logs.map((l) => l.blockNumber))].map((n) => publicClient.getBlock({ blockNumber: n })),
      )
      const time = Object.fromEntries(blocks.map((b) => [String(b.number), b.timestamp]))
      return logs
        .map((l) => ({
          runId: l.args.runId,
          from: Number(l.args.from),
          to: Number(l.args.to),
          hash: l.transactionHash,
          time: time[String(l.blockNumber)],
        }))
        .reverse()
    },
  })

  return (
    <Card title="Payroll history" testId="history">
      {!history.data?.length ? (
        <p className="muted">No payroll runs yet.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Run</th>
              <th>When</th>
              <th>Employees paid</th>
              <th>Transaction</th>
            </tr>
          </thead>
          <tbody>
            {history.data.map((h) => (
              <tr key={h.hash}>
                <td>#{h.runId}</td>
                <td>{formatDate(h.time)}</td>
                <td>
                  {h.to - h.from} <span className="muted small">(amounts encrypted)</span>
                </td>
                <td>
                  <code>{shortAddress(h.hash)}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  )
}
