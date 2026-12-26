// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { isAddress } from "viem";
import { useAccount, usePublicClient } from "wagmi";
import { LockClosedIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Button, Card, Input } from "components/ui";
import { FormError } from "components/web3/SoftAlert";
import { useTx } from "app/contexts/tx/context";
import { targetChain } from "configs/chains.config";
import { TOKEN, tokenAbi } from "configs/contracts.config";
import { encryptUint64 } from "lib/fhevm";
import { parseAmount } from "lib/format";
import { useWrite } from "lib/wallet";

// ----------------------------------------------------------------------

const chainId = targetChain.id;

// A private transfer: the amount is encrypted in the browser before it is sent.
export function SendMoney({ onSent }) {
  const { address } = useAccount();
  const publicClient = usePublicClient({ chainId });
  const writeContractAsync = useWrite();
  const { run } = useTx();

  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState(null);

  async function send(e) {
    e.preventDefault();
    setError(null);
    if (!isAddress(to)) return setError("Enter a valid recipient address.");
    if (to.toLowerCase() === address.toLowerCase())
      return setError("You cannot send to yourself.");
    let value;
    try {
      value = parseAmount(amount);
    } catch (err) {
      return setError(err.message);
    }
    if (value <= 0n) return setError("Enter an amount above 0.");

    let encrypted;
    const receipt = await run({
      title: `Send ${amount} cUSD privately`,
      action: "transfer",
      send: async (setStep) => {
        setStep("Encrypting the amount in your browser…");
        encrypted = await encryptUint64({
          publicClient,
          value,
          contractAddress: TOKEN,
          userAddress: address,
        });
        setStep("Confirm in your wallet…");
        return writeContractAsync({
          address: TOKEN,
          abi: tokenAbi,
          functionName: "transfer",
          args: [to, encrypted.handle, encrypted.inputProof],
          chainId,
        });
      },
    });
    if (receipt) {
      onSent?.({
        hash: receipt.transactionHash,
        from: address,
        to,
        encryptedAmount: encrypted.handle,
      });
      setAmount("");
    }
  }

  return (
    <Card className="pb-5" data-testid="send-panel">
      <div className="flex items-center justify-between px-4 py-3 sm:px-5">
        <h2 className="dark:text-dark-100 font-medium tracking-wide text-gray-800">
          Send Money
        </h2>
      </div>
      <form onSubmit={send} className="px-4 sm:px-5" noValidate>
        <Input
          label="Recipient"
          placeholder="Recipient address 0x…"
          value={to}
          onChange={(e) => setTo(e.target.value.trim())}
          className="font-mono"
        />
        <div className="mt-4">
          <label htmlFor="amount">Amount</label>
          <div className="mt-1.5 flex -space-x-px">
            <span className="dark:border-dark-450 dark:text-dark-300 flex items-center rounded-lg border border-gray-300 px-3 text-gray-400 ltr:rounded-r-none rtl:rounded-l-none">
              cUSD
            </span>
            <Input
              id="amount"
              placeholder="Amount (cUSD)"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.trim())}
              classNames={{
                root: "relative flex-1 hover:z-1 focus:z-1",
                input: "ltr:rounded-l-none rtl:rounded-r-none",
              }}
            />
          </div>
        </div>

        <div className="dark:text-dark-300 mt-5 flex justify-between text-gray-400">
          <p className="text-xs-plus">Visible on-chain:</p>
          <p>sender, recipient</p>
        </div>

        <div className="mt-2 flex justify-between">
          <p>Amount on-chain:</p>
          <p className="dark:text-dark-100 inline-flex items-center gap-1 font-medium text-gray-800">
            <LockClosedIcon className="size-3.5" />
            Encrypted
          </p>
        </div>

        <Button type="submit" color="primary" className="mt-4 h-10 w-full">
          Send
        </Button>
        <FormError>{error}</FormError>
      </form>
    </Card>
  );
}

SendMoney.propTypes = {
  onSent: PropTypes.func,
};
