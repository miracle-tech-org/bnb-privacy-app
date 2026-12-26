import { useEffect, useRef, useState } from 'react'
import { useAccount, useConfig } from 'wagmi'
import { targetChain } from '../config/chains.js'
import { friendlyError } from '../lib/errors.js'
import { ensureChain, isWrongChain } from '../lib/wallet.js'
import { useAuth } from '../providers/AuthProvider.jsx'

/**
 * Walks a connected wallet through the two steps it needs, in an order that works with every wallet:
 *   1. sign in: asked for automatically, once per account (also after switching accounts in the wallet)
 *   2. right network: asked for once after sign-in; if declined, a banner keeps a "Switch" button
 * Each prompt is asked once per account, so closing a wallet window never leads to a loop of popups.
 */
export function WalletGuard() {
  const config = useConfig()
  const { address, chainId, isConnected } = useAccount()
  const { status, signIn } = useAuth()
  const prompted = useRef({ signIn: new Set(), chain: new Set() })
  const [switching, setSwitching] = useState(false)
  const [error, setError] = useState(null)
  const key = address?.toLowerCase()

  // 1. Connected but signed out: ask to sign in
  useEffect(() => {
    if (!isConnected || !key || status !== 'unauthenticated' || prompted.current.signIn.has(key)) return
    prompted.current.signIn.add(key)
    signIn()
  }, [isConnected, key, status, signIn])

  async function switchNow() {
    setSwitching(true)
    setError(null)
    try {
      await ensureChain(config)
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setSwitching(false)
    }
  }

  // 2. Signed in on another network: ask the wallet to switch (one wallet prompt at a time)
  const wrong = isConnected && isWrongChain(chainId)
  useEffect(() => {
    if (!wrong || status !== 'authenticated' || prompted.current.chain.has(key)) return
    prompted.current.chain.add(key)
    switchNow()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wrong, status, key])

  useEffect(() => setError(null), [key, chainId])

  if (!wrong) return null
  return (
    <div className="network-banner" role="alert" data-testid="wrong-network">
      <span>
        Your wallet is on another network. PayVeil runs on <strong>{targetChain.name}</strong>.
      </span>
      <button onClick={switchNow} disabled={switching} data-testid="switch-network">
        {switching ? 'Confirm in your wallet…' : `Switch to ${targetChain.name}`}
      </button>
      {error && <span className="error small">{error}</span>}
    </div>
  )
}
