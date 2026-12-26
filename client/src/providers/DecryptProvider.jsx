import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useAccount, useConfig, usePublicClient } from 'wagmi'
import { getWalletClient } from 'wagmi/actions'
import { zeroHash } from 'viem'
import { targetChain } from '../config/chains.js'
import { PAYROLL, TOKEN } from '../config/contracts.js'
import { decryptHandles, hasPermit } from '../lib/fhevm.js'
import { friendlyError } from '../lib/errors.js'
import { ensureChain } from '../lib/wallet.js'

// Decrypted values, kept in memory for this account only (cleared on account switch, never stored).
// handle → bigint. A zero handle means "never set", which is shown as 0 without asking the network.
//
// Requests run one at a time (a queue), and each checks what is still missing when its turn comes,
// so a click and an automatic reveal can never race each other.

const DecryptContext = createContext(null)

export function DecryptProvider({ children }) {
  const { address } = useAccount()
  const config = useConfig()
  const publicClient = usePublicClient({ chainId: targetChain.id })
  const [values, setValues] = useState(() => new Map())
  const [pending, setPending] = useState(0) // number of queued or running requests
  const [error, setError] = useState(null)

  // Source of truth, updated synchronously (state only catches up on the next render)
  const store = useRef({ owner: address, map: new Map() })
  const queue = useRef(Promise.resolve())

  // New account: forget everything. Requests still running for the old account are dropped (see below).
  if (store.current.owner !== address) store.current = { owner: address, map: new Map() }
  useEffect(() => {
    setValues(new Map())
    setError(null)
  }, [address])

  /** Decrypts handles from one contract. Returns true on success. Asks for one signature per session. */
  const reveal = useCallback(
    (contractAddress, handles) => {
      const owner = address
      const job = async () => {
        const mine = store.current.owner === owner ? store.current : null
        if (!mine) return false // account changed while this request waited
        const unique = [...new Set(handles.filter(Boolean))]
        unique.filter((h) => h === zeroHash).forEach((h) => mine.map.set(h, 0n))
        const todo = unique.filter((h) => !mine.map.has(h))
        if (todo.length) {
          // The permit is signed for the app's network: the wallet must be on it
          await ensureChain(config)
          // Fresh wallet client for THIS account (a cached one can lag behind an account switch)
          const walletClient = await getWalletClient(config, { chainId: targetChain.id, account: owner })
          const clear = await decryptHandles({
            publicClient,
            walletClient,
            contractAddress,
            handles: todo,
            permitContracts: [TOKEN, PAYROLL],
          })
          if (clear.length !== todo.length || clear.some((v) => v === undefined))
            throw new Error(`Asked to decrypt ${todo.length} values but got ${clear.length} back. Try again.`)
          if (store.current !== mine) return false // account changed during the request: drop the result
          todo.forEach((h, i) => mine.map.set(h, clear[i]))
        }
        if (store.current === mine) setValues(new Map(mine.map))
        return true
      }

      setError(null)
      setPending((n) => n + 1)
      const run = queue.current.then(job).catch((e) => {
        if (store.current.owner === owner) setError(friendlyError(e))
        return false
      })
      queue.current = run
      return run.finally(() => setPending((n) => n - 1))
    },
    [address, config, publicClient],
  )

  return (
    <DecryptContext.Provider
      value={{
        values,
        reveal,
        pending: pending > 0,
        error,
        clearError: () => setError(null),
        unlocked: hasPermit(address),
      }}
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
 * If something is still locked once the queue is idle, it tries once more for the same set of handles.
 */
export function useAutoReveal(contractAddress, handles) {
  const { reveal, unlocked, values, pending } = useContext(DecryptContext)
  const list = handles.filter(Boolean)
  const key = list.join(',')
  const missing = list.some((h) => !values.has(h))
  const tries = useRef({ key: null, count: 0 })
  useEffect(() => {
    if (!unlocked || !missing || pending) return
    if (tries.current.key !== key) tries.current = { key, count: 0 }
    if (tries.current.count >= 2) return // don't loop on a value this wallet may not read
    tries.current.count++
    reveal(contractAddress, list)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, unlocked, missing, pending])
}
