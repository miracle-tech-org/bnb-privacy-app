import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { RainbowKitAuthenticationProvider, createAuthenticationAdapter } from '@rainbow-me/rainbowkit'
import { createSiweMessage } from 'viem/siwe'
import { useAccount } from 'wagmi'
import { api, setAuthToken } from '../lib/api.js'

// Wallet sign-in (SIWE). RainbowKit shows the "Sign message" step right after connecting.
// The signature is free (no transaction). The server returns a session token, kept per address.

const STORAGE_KEY = 'payveil.sessions'
const AuthContext = createContext({ status: 'unauthenticated' })

function loadSessions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {}
  } catch {
    return {}
  }
}
function saveSession(address, session) {
  const all = loadSessions()
  if (session) all[address.toLowerCase()] = session
  else delete all[address.toLowerCase()]
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all))
}

export function AuthProvider({ children }) {
  const { address, status: connection } = useAccount()
  const [status, setStatus] = useState('loading')

  // When the account changes, reuse its saved session if the server still accepts it
  useEffect(() => {
    let cancelled = false
    if (!address) {
      setAuthToken(null)
      // Only 'reconnecting' (page load with a remembered wallet) may show loading. During a fresh
      // connect it must stay 'unauthenticated': a status change closes RainbowKit's sign-in modal.
      setStatus(connection === 'reconnecting' ? 'loading' : 'unauthenticated')
      return
    }
    const saved = loadSessions()[address.toLowerCase()]
    if (!saved || saved.expiresAt < Date.now()) {
      setAuthToken(null)
      setStatus('unauthenticated')
      return
    }
    setAuthToken(saved.token)
    setStatus('loading')
    api
      .me()
      .then((me) => {
        if (cancelled) return
        if (me.address === address.toLowerCase()) setStatus('authenticated')
        else throw new Error('session for another wallet')
      })
      .catch(() => {
        if (cancelled) return
        saveSession(address, null)
        setAuthToken(null)
        setStatus('unauthenticated')
      })
    return () => {
      cancelled = true
    }
  }, [address, connection])

  const adapter = useMemo(
    () =>
      createAuthenticationAdapter({
        getNonce: async () => (await api.nonce()).nonce,
        createMessage: ({ nonce, address: signer, chainId }) =>
          createSiweMessage({
            domain: window.location.host,
            address: signer,
            statement: 'Sign in to PayVeil. This is free and does not send a transaction.',
            uri: window.location.origin,
            version: '1',
            chainId,
            nonce,
          }),
        verify: async ({ message, signature }) => {
          try {
            const session = await api.verify(message, signature)
            saveSession(session.address, session)
            setAuthToken(session.token)
            setStatus('authenticated')
            return true
          } catch {
            return false
          }
        },
        signOut: async () => {
          if (address) saveSession(address, null)
          setAuthToken(null)
          setStatus('unauthenticated')
        },
      }),
    [address],
  )

  return (
    <AuthContext.Provider value={{ status }}>
      <RainbowKitAuthenticationProvider adapter={adapter} status={status}>
        {children}
      </RainbowKitAuthenticationProvider>
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const { status } = useContext(AuthContext)
  return { status, signedIn: status === 'authenticated' }
}
