import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { usePublicClient } from 'wagmi'
import { decodeEventLog, decodeFunctionData, formatEther, isAddress, isHash } from 'viem'
import { isLocal, targetChain } from '../config/chains.js'
import { PAYROLL, TOKEN, payrollAbi, tokenAbi } from '../config/contracts.js'
import { Card } from '../components/ui.jsx'
import { formatDate, shortAddress } from '../lib/format.js'

// A small block explorer for the local Hardhat chain (BscScan can't see a chain on your machine).
// It shows exactly what the public can see: addresses, methods, events, and encrypted handles, never amounts.
//   /explorer                 latest transactions
//   /explorer?tx=0x…          one transaction, decoded
//   /explorer?address=0x…     an account or contract
//   /explorer?block=123       one block

const chainId = targetChain.id
const symbol = targetChain.nativeCurrency.symbol
const RECENT_BLOCKS = 25
const ADDRESS_SCAN_BLOCKS = 2000

// Contracts we can decode, plus well-known local addresses
const CONTRACTS = [
  { address: TOKEN, name: 'ConfidentialToken', abi: tokenAbi },
  { address: PAYROLL, name: 'ConfidentialPayroll', abi: payrollAbi },
].filter((c) => c.address)
const KNOWN = {
  '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266': 'Hardhat #0 (gas faucet)',
  '0x50157cffd6bbfa2dece204a89ec419c23ef5755d': 'Zama ACL',
  '0x36772142b74871f255cbd7a3e89b401d3e45825f': 'Zama InputVerifier',
  '0x901f8942346f7ab3a01f6d7613119bca447bb030': 'Zama KMSVerifier',
  '0x44aa028fd264c76bf4a8f8b4d8a5272f6ae25cac': 'Zama ProtocolConfig',
}
const contractAt = (address) => CONTRACTS.find((c) => c.address.toLowerCase() === address?.toLowerCase())
const nameOf = (address) => contractAt(address)?.name ?? KNOWN[address?.toLowerCase()]

function decodeCall(tx) {
  if (!tx.to) return { method: 'Contract creation' }
  const contract = contractAt(tx.to)
  if (!tx.input || tx.input === '0x') return { method: 'Transfer' }
  if (!contract) return { method: tx.input.slice(0, 10) }
  try {
    const { functionName, args = [] } = decodeFunctionData({ abi: contract.abi, data: tx.input })
    const item = contract.abi.find(
      (x) => x.type === 'function' && x.name === functionName && (x.inputs?.length ?? 0) === args.length,
    )
    return { method: functionName, inputs: item?.inputs ?? [], args }
  } catch {
    return { method: tx.input.slice(0, 10) }
  }
}

function decodeLog(log) {
  const contract = contractAt(log.address)
  if (!contract) return { name: null }
  try {
    const { eventName, args } = decodeEventLog({ abi: contract.abi, data: log.data, topics: log.topics })
    const item = contract.abi.find((x) => x.type === 'event' && x.name === eventName)
    return { name: eventName, inputs: item?.inputs ?? [], args }
  } catch {
    return { name: null }
  }
}

// ---------------------------------------------------------------- page

export function Explorer() {
  const [params] = useSearchParams()
  const tx = params.get('tx')
  const address = params.get('address')
  const block = params.get('block')

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Explorer</h1>
          <p className="muted small">
            {isLocal
              ? 'Your local Hardhat chain, as the public sees it. Amounts only ever appear as encrypted handles.'
              : `Network: ${targetChain.name}`}
          </p>
        </div>
        <SearchBox />
      </div>
      {!isLocal ? (
        <TestnetLinks />
      ) : tx ? (
        <TxDetail hash={tx} />
      ) : address ? (
        <AddressDetail address={address} />
      ) : block ? (
        <BlockDetail number={block} />
      ) : (
        <Latest />
      )}
    </div>
  )
}

function SearchBox() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [error, setError] = useState(null)
  function submit(e) {
    e.preventDefault()
    const v = q.trim()
    if (isHash(v)) navigate(`/explorer?tx=${v}`)
    else if (isAddress(v)) navigate(`/explorer?address=${v}`)
    else if (/^\d+$/.test(v)) navigate(`/explorer?block=${v}`)
    else return setError('Enter a tx hash, an address or a block number')
    setError(null)
    setQ('')
  }
  return (
    <form className="row-form explorer-search" onSubmit={submit}>
      <input placeholder="Tx hash, address or block" value={q} onChange={(e) => setQ(e.target.value)} />
      <button type="submit">Search</button>
      {error && <span className="error small">{error}</span>}
    </form>
  )
}

function TestnetLinks() {
  return (
    <Card title="Use BscScan on testnet">
      <p>On BSC testnet every transaction is public on testnet BscScan:</p>
      <ul className="plain-list">
        {CONTRACTS.map((c) => (
          <li key={c.address}>
            <a href={`https://testnet.bscscan.com/address/${c.address}`} target="_blank" rel="noreferrer">
              {c.name} · {c.address}
            </a>
          </li>
        ))}
      </ul>
    </Card>
  )
}

// ---------------------------------------------------------------- latest

function Latest() {
  const client = usePublicClient({ chainId })
  const latest = useQuery({
    queryKey: ['explorer', 'latest'],
    refetchInterval: 3000,
    queryFn: async () => {
      const head = await client.getBlockNumber()
      const numbers = []
      for (let n = head; n >= 0n && numbers.length < RECENT_BLOCKS; n--) numbers.push(n)
      const blocks = await Promise.all(numbers.map((n) => client.getBlock({ blockNumber: n, includeTransactions: true })))
      return { head, blocks }
    },
  })
  if (latest.isError) return <p className="error">Can't reach the local chain. Is `npm run chain` running?</p>
  if (!latest.data) return <p className="muted">Loading…</p>
  const txs = latest.data.blocks.flatMap((b) => b.transactions.map((t) => ({ ...t, timestamp: b.timestamp })))

  return (
    <>
      <div className="stats">
        <div className="stat">
          <div className="stat-label">Latest block</div>
          <div className="stat-value">
            <Link to={`/explorer?block=${latest.data.head}`}>#{String(latest.data.head)}</Link>
          </div>
          <div className="stat-hint">Updates every 3 seconds</div>
        </div>
        {CONTRACTS.map((c) => (
          <div className="stat" key={c.address}>
            <div className="stat-label">{c.name}</div>
            <div className="stat-value small">
              <AddrLink address={c.address} plain />
            </div>
          </div>
        ))}
      </div>
      <Card title={`Transactions in the last ${latest.data.blocks.length} blocks`}>
        <TxTable txs={txs} />
      </Card>
    </>
  )
}

function TxTable({ txs }) {
  if (!txs.length) return <p className="muted">No transactions.</p>
  return (
    <table className="table explorer-table" data-testid="explorer-txs">
      <thead>
        <tr>
          <th>Tx</th>
          <th>Method</th>
          <th>Block</th>
          <th>Age</th>
          <th>From</th>
          <th>To</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        {txs.map((t) => (
          <tr key={t.hash}>
            <td>
              <Link to={`/explorer?tx=${t.hash}`}>
                <code>{shortAddress(t.hash)}</code>
              </Link>
            </td>
            <td>
              <span className="badge">{decodeCall(t).method}</span>
            </td>
            <td>
              <Link to={`/explorer?block=${t.blockNumber}`}>{String(t.blockNumber)}</Link>
            </td>
            <td className="small muted">{age(t.timestamp)}</td>
            <td>
              <AddrLink address={t.from} />
            </td>
            <td>{t.to ? <AddrLink address={t.to} /> : <span className="muted">new contract</span>}</td>
            <td className="small">{t.value ? `${formatEther(t.value)} ${symbol}` : '0'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ---------------------------------------------------------------- tx

function TxDetail({ hash }) {
  const client = usePublicClient({ chainId })
  const q = useQuery({
    queryKey: ['explorer', 'tx', hash],
    queryFn: async () => {
      const [tx, receipt] = await Promise.all([
        client.getTransaction({ hash }),
        client.getTransactionReceipt({ hash }).catch(() => null),
      ])
      const block = await client.getBlock({ blockNumber: tx.blockNumber })
      return { tx, receipt, timestamp: block.timestamp }
    },
  })
  if (q.isError) return <p className="error">Transaction not found on this chain.</p>
  if (!q.data) return <p className="muted">Loading…</p>
  const { tx, receipt, timestamp } = q.data
  const call = decodeCall(tx)

  return (
    <>
      <Card title="Transaction" testId="explorer-tx">
        <table className="table kv">
          <tbody>
            <Row label="Hash">
              <code className="wrap">{tx.hash}</code>
            </Row>
            <Row label="Status">
              {receipt?.status === 'success' ? (
                <span className="badge badge-ok">Success</span>
              ) : (
                <span className="badge badge-bad">Failed</span>
              )}
            </Row>
            <Row label="Block">
              <Link to={`/explorer?block=${tx.blockNumber}`}>{String(tx.blockNumber)}</Link>{' '}
              <span className="muted small">· {formatDate(timestamp)}</span>
            </Row>
            <Row label="From">
              <AddrLink address={tx.from} full />
            </Row>
            <Row label="To">
              {tx.to ? (
                <AddrLink address={tx.to} full />
              ) : (
                <>
                  New contract <AddrLink address={receipt?.contractAddress} full />
                </>
              )}
            </Row>
            <Row label="Value">
              {formatEther(tx.value)} {symbol}
            </Row>
            <Row label="Gas used">
              {receipt ? Number(receipt.gasUsed).toLocaleString('en-US') : '—'}
              <span className="muted small"> · nonce {tx.nonce}</span>
            </Row>
          </tbody>
        </table>
      </Card>

      <Card title={`Call: ${call.method}`}>
        {call.inputs?.length ? (
          <table className="table kv">
            <tbody>
              {call.inputs.map((input, i) => (
                <Row key={input.name || i} label={`${input.name} (${input.internalType ?? input.type})`}>
                  <Value input={input} value={call.args[i]} />
                </Row>
              ))}
            </tbody>
          </table>
        ) : call.inputs ? (
          <p className="muted">No arguments.</p>
        ) : (
          <details>
            <summary className="muted small">Input data ({(tx.input.length - 2) / 2} bytes)</summary>
            <code className="wrap small">{tx.input}</code>
          </details>
        )}
      </Card>

      <Events logs={receipt?.logs ?? []} />
    </>
  )
}

/** App events first; Zama's internal events (FHE operations, ACL grants) folded away. */
function Events({ logs }) {
  const app = logs.filter((l) => contractAt(l.address))
  const zama = logs.filter((l) => !contractAt(l.address))
  return (
    <Card title={`Events (${app.length})`}>
      {!app.length ? (
        <p className="muted">No app events.</p>
      ) : (
        <ol className="plain-list events">
          {app.map((log) => (
            <EventItem key={log.logIndex} log={log} />
          ))}
        </ol>
      )}
      {zama.length > 0 && (
        <details className="zama-events">
          <summary className="muted small">
            + {zama.length} internal Zama events (encrypted operations and access grants, no amounts)
          </summary>
          <ol className="plain-list events">
            {zama.map((log) => (
              <EventItem key={log.logIndex} log={log} />
            ))}
          </ol>
        </details>
      )}
    </Card>
  )
}

function EventItem({ log }) {
  const ev = decodeLog(log)
  return (
    <li className="event">
      <div>
        <strong>{ev.name ?? 'Event'}</strong> <span className="muted small">from</span> <AddrLink address={log.address} />
      </div>
      {ev.name ? (
        ev.inputs.length > 0 && (
          <div className="event-args small">
            {ev.inputs.map((input) => (
              <div key={input.name}>
                <span className="muted">{input.name}:</span> <Value input={input} value={ev.args[input.name]} />
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="muted small">Internal Zama event (encrypted-computation bookkeeping)</div>
      )}
    </li>
  )
}

/** Renders one decoded value. Encrypted types are labeled: that's all the public ever gets. */
function Value({ input, value }) {
  const t = input.internalType ?? input.type
  if (/euint|ebool|eaddress/i.test(t))
    return (
      <span>
        <span className="secret">🔒 encrypted</span> <code className="small">{shortAddress(value)}</code>
      </span>
    )
  if (input.type === 'bytes')
    return (
      <span className="muted small">
        {value === '0x' ? 'empty' : `${(value.length - 2) / 2} bytes${/proof/i.test(input.name) ? ' (input proof)' : ''}`}
      </span>
    )
  if (input.type === 'address') return <AddrLink address={value} />
  if (input.type === 'address[]')
    return (
      <span>
        {value.map((a) => (
          <AddrLink key={a} address={a} />
        ))}
      </span>
    )
  if (/^uint(48|64)$/.test(input.type) && /until|at$|time/i.test(input.name))
    return (
      <span>
        {String(value)} <span className="muted small">({formatDate(value)})</span>
      </span>
    )
  if (typeof value === 'bigint') return <span>{String(value)}</span>
  if (Array.isArray(value)) return <code className="small">{JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? String(v) : v))}</code>
  return <span>{String(value)}</span>
}

// ---------------------------------------------------------------- address

function AddressDetail({ address }) {
  const client = usePublicClient({ chainId })
  const q = useQuery({
    queryKey: ['explorer', 'address', address.toLowerCase()],
    refetchInterval: 5000,
    queryFn: async () => {
      const [balance, nonce, code, head] = await Promise.all([
        client.getBalance({ address }),
        client.getTransactionCount({ address }),
        client.getCode({ address }),
        client.getBlockNumber(),
      ])
      // Local chains are small: scan recent blocks for this address's transactions
      const lower = address.toLowerCase()
      const numbers = []
      for (let n = head; n >= 0n && numbers.length < ADDRESS_SCAN_BLOCKS; n--) numbers.push(n)
      const txs = []
      for (let i = 0; i < numbers.length; i += 50) {
        const blocks = await Promise.all(
          numbers.slice(i, i + 50).map((n) => client.getBlock({ blockNumber: n, includeTransactions: true })),
        )
        for (const b of blocks)
          for (const t of b.transactions)
            if (t.from.toLowerCase() === lower || t.to?.toLowerCase() === lower) txs.push({ ...t, timestamp: b.timestamp })
      }
      return { balance, nonce, isContract: Boolean(code && code !== '0x'), txs, scanned: numbers.length }
    },
  })
  if (!q.data) return <p className="muted">{q.isError ? 'Could not load this address.' : 'Loading…'}</p>
  const { balance, nonce, isContract, txs, scanned } = q.data
  const name = nameOf(address)

  return (
    <>
      <Card title={isContract ? `Contract${name ? `: ${name}` : ''}` : `Account${name ? `: ${name}` : ''}`}>
        <table className="table kv">
          <tbody>
            <Row label="Address">
              <code className="wrap">{address}</code>
            </Row>
            <Row label="Balance">
              {formatEther(balance)} {symbol}
            </Row>
            {!isContract && <Row label="Transactions sent">{nonce}</Row>}
            {contractAt(address)?.name === 'ConfidentialToken' && (
              <Row label="Token balances">
                <span className="muted small">Encrypted per holder. Only each holder can decrypt their own.</span>
              </Row>
            )}
          </tbody>
        </table>
      </Card>
      <Card title={`Transactions (${txs.length})`}>
        <p className="muted small">Last {scanned} blocks.</p>
        <TxTable txs={txs} />
      </Card>
    </>
  )
}

// ---------------------------------------------------------------- block

function BlockDetail({ number }) {
  const client = usePublicClient({ chainId })
  const q = useQuery({
    queryKey: ['explorer', 'block', number],
    queryFn: () => client.getBlock({ blockNumber: BigInt(number), includeTransactions: true }),
  })
  if (q.isError) return <p className="error">Block not found.</p>
  if (!q.data) return <p className="muted">Loading…</p>
  const b = q.data
  const n = Number(b.number)
  return (
    <>
      <Card
        title={`Block #${n}`}
        actions={
          <span className="actions small">
            {n > 0 && <Link to={`/explorer?block=${n - 1}`}>← Previous</Link>}
            <Link to={`/explorer?block=${n + 1}`}>Next →</Link>
          </span>
        }
      >
        <table className="table kv">
          <tbody>
            <Row label="Time">{formatDate(b.timestamp)}</Row>
            <Row label="Hash">
              <code className="wrap">{b.hash}</code>
            </Row>
            <Row label="Gas used">{Number(b.gasUsed).toLocaleString('en-US')}</Row>
          </tbody>
        </table>
      </Card>
      <Card title={`Transactions (${b.transactions.length})`}>
        <TxTable txs={b.transactions.map((t) => ({ ...t, timestamp: b.timestamp }))} />
      </Card>
    </>
  )
}

// ---------------------------------------------------------------- bits

function Row({ label, children }) {
  return (
    <tr>
      <th>{label}</th>
      <td>{children}</td>
    </tr>
  )
}

function AddrLink({ address, full, plain }) {
  if (!address) return null
  const name = !plain && nameOf(address)
  return (
    <Link to={`/explorer?address=${address}`} className="addr-link" title={address}>
      {name ? <span className="addr-name">{name}</span> : <code>{full ? address : shortAddress(address)}</code>}
    </Link>
  )
}

function age(timestamp) {
  const s = Math.max(0, Math.floor(Date.now() / 1000) - Number(timestamp))
  if (s < 60) return `${s}s ago`
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}
