import { useState } from 'react'
import { useAccount, usePublicClient, useReadContract } from 'wagmi'
import { useWrite } from '../lib/wallet.js'
import { isAddress } from 'viem'
import { explorerTxUrl, targetChain } from '../config/chains.js'
import { TOKEN, tokenAbi } from '../config/contracts.js'
import { encryptUint64 } from '../lib/fhevm.js'
import { parseAmount, shortAddress } from '../lib/format.js'
import { useTx } from '../providers/TxProvider.jsx'
import { useAutoReveal, useDecrypt } from '../providers/DecryptProvider.jsx'
import { Card, DecryptError, RevealButton, Secret } from './ui.jsx'

const chainId = targetChain.id

// Confidential token: claim test cUSD, reveal your own balance, send a private amount.
export function TokenPanel() {
  const { address } = useAccount()
  const publicClient = usePublicClient({ chainId })
  const writeContractAsync = useWrite()
  const { run } = useTx()
  const { reveal } = useDecrypt()
  const balance = useReadContract({ address: TOKEN, abi: tokenAbi, functionName: 'balanceOf', args: [address], chainId })
  useAutoReveal(TOKEN, [balance.data])

  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [formError, setFormError] = useState(null)
  const [lastTransfer, setLastTransfer] = useState(null) // what the public can see

  async function claim() {
    await run({
      title: 'Claim 10,000 test cUSD',
      action: 'claim',
      send: () => writeContractAsync({ address: TOKEN, abi: tokenAbi, functionName: 'claim', chainId }),
    })
  }

  async function send(e) {
    e.preventDefault()
    setFormError(null)
    if (!isAddress(to)) return setFormError('Enter a valid recipient address.')
    if (to.toLowerCase() === address.toLowerCase()) return setFormError('You cannot send to yourself.')
    let value
    try {
      value = parseAmount(amount)
    } catch (err) {
      return setFormError(err.message)
    }
    if (value <= 0n) return setFormError('Enter an amount above 0.')

    let encrypted
    const receipt = await run({
      title: `Send ${amount} cUSD privately`,
      action: 'transfer',
      send: async (setStep) => {
        setStep('Encrypting the amount in your browser…')
        encrypted = await encryptUint64({ publicClient, value, contractAddress: TOKEN, userAddress: address })
        setStep('Confirm in your wallet…')
        return writeContractAsync({
          address: TOKEN,
          abi: tokenAbi,
          functionName: 'transfer',
          args: [to, encrypted.handle, encrypted.inputProof],
          chainId,
        })
      },
    })
    if (receipt) {
      setLastTransfer({ hash: receipt.transactionHash, from: address, to, encryptedAmount: encrypted.handle })
      setAmount('')
    }
  }

  return (
    <Card
      title="Private cUSD"
      testId="token-panel"
      actions={<RevealButton onReveal={() => reveal(TOKEN, [balance.data])} label="Decrypt my balance" testId="reveal-balance" />}
    >
      <div className="balance-row">
        <div>
          <div className="muted small">Your balance</div>
          <div className="balance">
            <Secret handle={balance.data} testId="token-balance" />
          </div>
        </div>
        <button className="secondary" onClick={claim} data-testid="claim">
          Get 10,000 test cUSD
        </button>
      </div>
      <p className="muted small">Only you can decrypt your balance. Your wallet asks you to sign once (free, no gas).</p>
      <DecryptError />

      <form className="send-form" onSubmit={send}>
        <h3>Send privately</h3>
        <input placeholder="Recipient address 0x…" value={to} onChange={(e) => setTo(e.target.value.trim())} />
        <input placeholder="Amount (cUSD)" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.trim())} />
        <button type="submit">Send</button>
      </form>
      {formError && <p className="error">{formError}</p>}

      {lastTransfer && (
        <div className="public-view" data-testid="public-view">
          <strong>What everyone else sees on-chain</strong>
          <table>
            <tbody>
              <tr>
                <td>From</td>
                <td>{shortAddress(lastTransfer.from)}</td>
              </tr>
              <tr>
                <td>To</td>
                <td>{shortAddress(lastTransfer.to)}</td>
              </tr>
              <tr>
                <td>Amount</td>
                <td>
                  🔒 <code>{shortAddress(lastTransfer.encryptedAmount)}</code> (encrypted handle)
                </td>
              </tr>
              <tr>
                <td>Tx</td>
                <td>
                  {explorerTxUrl(lastTransfer.hash) ? (
                    <a href={explorerTxUrl(lastTransfer.hash)} target="_blank" rel="noreferrer">
                      {shortAddress(lastTransfer.hash)}
                    </a>
                  ) : (
                    <code>{shortAddress(lastTransfer.hash)}</code>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
