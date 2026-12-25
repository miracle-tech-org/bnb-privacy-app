import { useQuery } from '@tanstack/react-query'
import { useAccount } from 'wagmi'
import { GasPanel } from '../components/GasPanel.jsx'
import { TokenPanel } from '../components/TokenPanel.jsx'
import { Card, RequireWallet } from '../components/ui.jsx'
import { explorerTxUrl, isLocal, targetChain } from '../config/chains.js'
import { api } from '../lib/api.js'
import { shortAddress } from '../lib/format.js'

export function Wallet() {
  const { address } = useAccount()
  return (
    <RequireWallet role="Wallet">
      <WalletHome key={address} address={address} />
    </RequireWallet>
  )
}

function WalletHome({ address }) {
  const txs = useQuery({ queryKey: ['transactions', address], queryFn: () => api.listTransactions(address) })
  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Wallet</h1>
          <p className="muted small">
            Network: {targetChain.name}
            {isLocal && ' (local test chain, mock encryption)'}
          </p>
        </div>
      </div>
      <GasPanel />
      <TokenPanel />
      <Card title="Your activity">
        <p className="muted small">Transaction hashes only. Amounts are never sent to our server.</p>
        {txs.data?.length ? (
          <ul className="plain-list" data-testid="tx-list">
            {txs.data.map((tx) => (
              <li key={tx.txHash}>
                <span className="badge">{tx.action}</span>{' '}
                {explorerTxUrl(tx.txHash) ? (
                  <a href={explorerTxUrl(tx.txHash)} target="_blank" rel="noreferrer">
                    {shortAddress(tx.txHash)}
                  </a>
                ) : (
                  <code>{shortAddress(tx.txHash)}</code>
                )}
                {tx.createdAt && <span className="muted small"> · {new Date(tx.createdAt).toLocaleString()}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No transactions yet.</p>
        )}
      </Card>
    </div>
  )
}
