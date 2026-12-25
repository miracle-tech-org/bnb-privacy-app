import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { targetChain, isLocal } from '../config/chains.js'
import { api } from '../lib/api.js'

const ROLES = [
  {
    to: '/employer',
    title: 'Employer',
    text: 'Create a company, add people with encrypted salaries, and pay everyone in one click.',
    cta: 'Run payroll',
  },
  {
    to: '/employee',
    title: 'Employee',
    text: 'See your own salary and payslips. Nobody else on the team can.',
    cta: 'See my pay',
  },
  {
    to: '/auditor',
    title: 'Auditor',
    text: 'Verify payroll totals without seeing what any single person earns.',
    cta: 'Audit totals',
  },
]

// Who can decrypt what. Enforced by Zama's access control list on-chain, not by this website.
const MATRIX = [
  ['Each salary', 'yes', 'own only', 'no', 'no'],
  ['Each payslip', 'yes', 'own only', 'no', 'no'],
  ['Payroll total', 'yes', 'no', 'yes', 'no'],
  ['Token balance', 'own only', 'own only', 'own only', 'no'],
  ['Who is employed, run dates', 'yes', 'yes', 'yes', 'yes'],
]

export function Home() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: api.health,
    retry: 3,
    refetchInterval: (q) => (q.state.status === 'error' || q.state.data?.db !== 'connected' ? 5000 : false),
  })

  return (
    <div className="stack landing">
      <section className="hero">
        <p className="eyebrow">Confidential payroll on BNB Chain</p>
        <h1>Pay your team on-chain. Keep every salary private.</h1>
        <p className="lead">
          PayVeil encrypts salaries and payments with Zama's fully homomorphic encryption. The contract adds, checks and
          pays encrypted numbers without ever seeing them. Each person can decrypt only what is theirs.
        </p>
        <div className="actions">
          <Link className="button" to="/employer">
            Start as an employer
          </Link>
          <Link className="button secondary" to="/employee">
            I'm an employee
          </Link>
        </div>
      </section>

      <section className="roles">
        {ROLES.map((r) => (
          <Link key={r.to} to={r.to} className="role-card">
            <h3>{r.title}</h3>
            <p>{r.text}</p>
            <span className="role-cta">{r.cta} →</span>
          </Link>
        ))}
      </section>

      <section className="card">
        <h2>Who can see what</h2>
        <table className="table matrix">
          <thead>
            <tr>
              <th></th>
              <th>Employer</th>
              <th>Employee</th>
              <th>Auditor</th>
              <th>Public</th>
            </tr>
          </thead>
          <tbody>
            {MATRIX.map(([what, ...cells]) => (
              <tr key={what}>
                <td>{what}</td>
                {cells.map((c, i) => (
                  <td key={i} className={`m-${c.replace(' ', '-')}`}>
                    {c === 'yes' ? '✓' : c === 'no' ? '🔒' : 'own only'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>How it works</h2>
        <ol className="steps">
          <li>
            <strong>Encrypt in the browser.</strong> When an employer types a salary, it is encrypted on their device. Only
            an encrypted handle and a proof go on-chain.
          </li>
          <li>
            <strong>Compute on encrypted data.</strong> On payday the contract moves encrypted amounts from the treasury to
            each employee and keeps an encrypted running total. If the treasury is short, the transfer becomes 0 instead of
            leaking a balance.
          </li>
          <li>
            <strong>Share keys, not numbers.</strong> The contract grants decryption rights per value: an employee for their
            own pay, the auditor for the totals. Decryption needs a signed permit from that wallet.
          </li>
        </ol>
      </section>

      <p className="muted small">
        Network: {targetChain.name}
        {isLocal && ' (local test chain, mock encryption)'} · API:{' '}
        {health.data ? `online (db ${health.data.db})` : health.isError ? 'offline, retrying…' : 'checking…'}
      </p>
    </div>
  )
}
