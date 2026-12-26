import { useState } from 'react'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount } from 'wagmi'
import { isDeployed } from '../config/contracts.js'
import { useAuth } from '../providers/AuthProvider.jsx'
import { useDecrypt } from '../providers/DecryptProvider.jsx'
import { formatAmount, shortAddress } from '../lib/format.js'

/** An encrypted amount: shows the clear value once this wallet has decrypted it, otherwise a lock. */
export function Secret({ handle, unit = 'cUSD', testId }) {
  const { values } = useDecrypt()
  if (!handle) return <span className="muted">—</span>
  const value = values.get(handle)
  if (value === undefined)
    return (
      <span className="secret" title={`Encrypted handle ${handle}`} data-testid={testId}>
        🔒 Encrypted
      </span>
    )
  return (
    <span className="revealed" data-testid={testId}>
      {formatAmount(value)} <span className="unit">{unit}</span>
    </span>
  )
}

/** A value nobody in this role may decrypt, by design. */
export function Hidden({ reason }) {
  return (
    <span className="secret secret-locked" title={reason}>
      🔒 Not visible to you
    </span>
  )
}

export function Address({ value, label }) {
  const [copied, setCopied] = useState(false)
  if (!value) return null
  return (
    <span className="address" title={value}>
      {label && <span className="address-label">{label}</span>}
      <code>{shortAddress(value)}</code>
      <button
        type="button"
        className="link"
        onClick={() => {
          navigator.clipboard?.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        }}
        aria-label="Copy address"
      >
        {copied ? '✓' : '⧉'}
      </button>
    </span>
  )
}

export function Stat({ label, children, hint, testId }) {
  return (
    <div className="stat" data-testid={testId}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{children}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  )
}

export function Card({ title, actions, children, className = '', testId }) {
  return (
    <section className={`card ${className}`} data-testid={testId}>
      {(title || actions) && (
        <header className="card-head">
          {title && <h2>{title}</h2>}
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

/** Reveal button + shared decrypt error, used on every role page. */
export function RevealButton({ onReveal, label = 'Reveal amounts', testId = 'reveal', ready = true }) {
  const { pending, unlocked } = useDecrypt()
  return (
    <button
      onClick={onReveal}
      disabled={pending || !ready}
      data-testid={testId}
      title={ready ? 'Decrypts in your browser. Free, no transaction.' : 'Loading encrypted values…'}
    >
      {pending ? 'Decrypting…' : `🔓 ${label}`}
      {!unlocked && !pending && <span className="btn-note"> (sign once)</span>}
    </button>
  )
}

export function DecryptError() {
  const { error, clearError } = useDecrypt()
  if (!error) return null
  return (
    <p className="error">
      {error}{' '}
      <button className="link" onClick={clearError}>
        Dismiss
      </button>
    </p>
  )
}

/** Shows children only with a connected, signed-in wallet on a chain where the contracts exist. */
export function RequireWallet({ role, children }) {
  const { isConnected } = useAccount()
  const { status, error, signIn } = useAuth()
  if (!isDeployed)
    return (
      <Card title="Contracts not deployed">
        <p>No contract addresses for this network. Deploy first (see README), then run npm run sync-abi.</p>
      </Card>
    )
  if (status === 'authenticated') return children
  return (
    <div className="gate">
      <h1>{role}</h1>
      {!isConnected ? (
        <>
          <p className="muted">Connect your wallet to continue.</p>
          <ConnectButton />
        </>
      ) : status === 'loading' ? (
        <p className="muted">Checking your session…</p>
      ) : (
        <>
          <p className="muted">
            {status === 'signing'
              ? 'Check your wallet: sign the message to sign in. It is free and sends no transaction.'
              : 'Sign in with your wallet to continue. It is one free signature, no transaction.'}
          </p>
          <button onClick={signIn} disabled={status === 'signing'} data-testid="sign-in">
            {status === 'signing' ? 'Waiting for your wallet…' : 'Sign in'}
          </button>
          {error && <p className="error small">{error}</p>}
        </>
      )}
    </div>
  )
}
