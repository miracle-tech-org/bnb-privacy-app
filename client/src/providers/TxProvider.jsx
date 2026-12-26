import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useConfig, usePublicClient } from 'wagmi'
import { explorerTxUrl, targetChain } from '../config/chains.js'
import { api, hasAuthToken } from '../lib/api.js'
import { friendlyError } from '../lib/errors.js'
import { ensureChain } from '../lib/wallet.js'
import { shortAddress } from '../lib/format.js'

// Runs a transaction with a visible status: "confirm in wallet" → "waiting" → "done" / "failed".
// Afterwards it logs the hash on the server (if signed in) and refreshes all on-chain data.

const TxContext = createContext(null)
let nextId = 0

export function TxProvider({ children }) {
  const publicClient = usePublicClient({ chainId: targetChain.id })
  const queryClient = useQueryClient()
  const config = useConfig()
  const [toasts, setToasts] = useState([])
  const timers = useRef({})

  const update = useCallback((id, patch) => {
    setToasts((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }, [])
  const dismiss = useCallback((id) => {
    clearTimeout(timers.current[id])
    setToasts((all) => all.filter((t) => t.id !== id))
  }, [])
  const dismissLater = useCallback((id, ms) => {
    timers.current[id] = setTimeout(() => dismiss(id), ms)
  }, [dismiss])

  /**
   * @param title   What the user is doing, e.g. "Run payroll"
   * @param action  Server log category (see server ACTIONS), optional
   * @param send    async (setStep) => txHash. Call setStep("Encrypting…") to show progress.
   * @returns the receipt, or null if it failed (the error is shown in the toast)
   */
  const run = useCallback(
    async ({ title, action, send }) => {
      const id = ++nextId
      setToasts((all) => [...all, { id, title, status: 'pending', text: 'Confirm in your wallet…' }])
      try {
        update(id, { text: `Check your wallet: it should be on ${targetChain.name}…` })
        await ensureChain(config)
        update(id, { text: 'Confirm in your wallet…' })
        const hash = await send((text) => update(id, { text }))
        update(id, { text: 'Waiting for the network…', hash })
        const receipt = await publicClient.waitForTransactionReceipt({ hash })
        if (receipt.status !== 'success') throw new Error('The transaction failed on-chain.')
        update(id, { text: 'Confirmed. Refreshing…' })
        // Log it before refreshing, so the activity list includes it. Best effort: never blocks on failure.
        if (action && hasAuthToken()) await api.recordTransaction(hash, action).catch(() => {})
        await queryClient.invalidateQueries()
        // "Done" only once the screen shows the new on-chain state
        update(id, { status: 'success', text: 'Done' })
        dismissLater(id, 4000)
        return receipt
      } catch (e) {
        update(id, { status: 'error', text: friendlyError(e) })
        dismissLater(id, 9000)
        return null
      }
    },
    [config, publicClient, queryClient, update, dismissLater],
  )

  return (
    <TxContext.Provider value={{ run }}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.status}`} data-testid="toast">
            <div className="toast-head">
              <span>{t.status === 'pending' ? '⏳' : t.status === 'success' ? '✅' : '⚠️'}</span>
              <strong>{t.title}</strong>
              <button className="link" onClick={() => dismiss(t.id)} aria-label="Dismiss">
                ×
              </button>
            </div>
            <div className="toast-text">{t.text}</div>
            {t.hash &&
              (explorerTxUrl(t.hash) ? (
                <a href={explorerTxUrl(t.hash)} target="_blank" rel="noreferrer" className="small">
                  View transaction {shortAddress(t.hash)}
                </a>
              ) : (
                <code className="small">{shortAddress(t.hash)}</code>
              ))}
          </div>
        ))}
      </div>
    </TxContext.Provider>
  )
}

export function useTx() {
  return useContext(TxContext)
}
