import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useAccount, useConfig, usePublicClient } from 'wagmi'
import { getWalletClient } from 'wagmi/actions'
import { zeroHash } from 'viem'
import { targetChain } from '../config/chains.js'
import { PAYROLL, TOKEN } from '../config/contracts.js'
import { decryptHandles, hasPermit } from '../lib/fhevm.js'
import { friendlyError } from '../lib/errors.js'

// Decrypted values, kept in memory for this account only (cleared on account switch, never stored).
// handle → bigint. A zero handle means "never set", which is shown as 0 without asking the network.

const DecryptContext = createContext(null)

export function DecryptProvider({ children }) {
  const { address } = useAccount()
  const config = useConfig()
  const publicClient = usePublicClient({ chainId: targetChain.id })
  const [values, setValues] = useState(() => new Map())
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)
  const known = useRef(values)
  known.current = values

  useEffect(() => {
    setValues(new Map())
    setError(null)
  }, [address])

  /** Decrypts handles from one contract. Returns true on success. Asks for one signature per session. */
  const reveal = useCallback(
    async (contractAddress, handles) => {
      const unique = [...new Set(handles.filter(Boolean))]
      const zero = unique.filter((h) => h === zeroHash)
      const todo = unique.filter((h) => h !== zeroHash && !known.current.has(h))
      setError(null)
      if (!todo.length) {
        if (zero.length) setValues((prev) => new Map([...prev, ...zero.map((h) => [h, 0n])]))
        return true
      }
      setPending(true)
      try {
        // Fresh wallet client for THIS account (a cached one can lag behind an account switch)
        const walletClient = await getWalletClient(config, { chainId: targetChain.id, account: address })
        const clear = await decryptHandles({
          publicClient,
          walletClient,
          contractAddress,
          handles: todo,
          permitContracts: [TOKEN, PAYROLL],
        })
        setValues((prev) => {
          const next = new Map(prev)
          zero.forEach((h) => next.set(h, 0n))
          todo.forEach((h, i) => next.set(h, clear[i]))
          return next
        })
        return true
      } catch (e) {
        setError(friendlyError(e))
        return false
      } finally {
        setPending(false)
      }
    },
    [address, config, publicClient],
  )

  return (
    <DecryptContext.Provider
      value={{ values, reveal, pending, error, clearError: () => setError(null), unlocked: hasPermit(address) }}
    >
      {children}
    </DecryptContext.Provider>
  )
}

export function useDecrypt() {
  return useContext(DecryptContext)
}

/**
 * Once this wallet has signed a permit, decrypt new handles as they appear (e.g. a balance after a
 * transfer) without another click or signature. Before that, does nothing: decrypting is opt-in.
 */
export function useAutoReveal(contractAddress, handles) {
  const { reveal, unlocked, values, pending } = useContext(DecryptContext)
  const list = handles.filter(Boolean)
  const key = list.join(',')
  const missing = list.some((h) => !values.has(h))
  useEffect(() => {
    if (unlocked && missing && !pending) reveal(contractAddress, list)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, unlocked])
}
