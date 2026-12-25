import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAccount, useBalance, useWaitForTransactionReceipt } from 'wagmi'
import { formatEther } from 'viem'
import { targetChain } from '../config/chains.js'
import { api } from '../lib/api.js'

// Shows the user's gas balance and, when it's too low, lets them claim some from our faucet.
export function GasPanel() {
  const { address } = useAccount()
  const queryClient = useQueryClient()

  const balance = useBalance({ address, chainId: targetChain.id, query: { enabled: !!address } })
  const status = useQuery({
    queryKey: ['faucet', address],
    queryFn: () => api.faucetStatus(address),
    enabled: !!address,
  })

  const claim = useMutation({ mutationFn: () => api.claimFaucet(address) })
  const receipt = useWaitForTransactionReceipt({ hash: claim.data?.txHash, chainId: targetChain.id })

  // Once the drip is confirmed, refresh the balance and the faucet status
  useEffect(() => {
    if (receipt.isSuccess) {
      balance.refetch()
      queryClient.invalidateQueries({ queryKey: ['faucet', address] })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt.isSuccess])

  if (!address) return null

  const symbol = balance.data?.symbol ?? targetChain.nativeCurrency.symbol
  const value = balance.data ? Number(formatEther(balance.data.value)) : null
  const minBalance = Number(status.data?.minBalance ?? 0.002)
  const low = value !== null && value < minBalance
  const waiting = claim.isPending || (claim.isSuccess && receipt.isLoading)

  return (
    <div className={`panel ${low ? 'panel-warn' : ''}`} data-testid="gas-panel">
      <div>
        <strong>Gas balance:</strong> {value === null ? '…' : `${value.toFixed(4)} ${symbol}`}
        {!low && value !== null && <span className="muted"> ✓ enough for transactions</span>}
      </div>

      {low && (
        <>
          <p>
            You need a little {symbol} to pay for transactions on {targetChain.name}.
          </p>

          {status.data?.eligible ? (
            <button onClick={() => claim.mutate()} disabled={waiting}>
              {claim.isPending ? 'Sending…' : waiting ? 'Confirming…' : `Get ${status.data.amount} ${symbol} free`}
            </button>
          ) : (
            status.data && (
              <p className="muted">
                {status.data.reason}
                {status.data.nextClaimAt && ` (next claim ${new Date(status.data.nextClaimAt).toLocaleString()})`}
              </p>
            )
          )}

          {claim.isError && <p className="error">{claim.error.message}</p>}

          {status.data?.officialFaucet && (
            <p className="muted">
              Or use the{' '}
              <a href={status.data.officialFaucet} target="_blank" rel="noreferrer">
                official BNB Chain faucet
              </a>
              .
            </p>
          )}
        </>
      )}
      {receipt.isSuccess && <p>Received! Your gas balance is updated.</p>}
    </div>
  )
}
