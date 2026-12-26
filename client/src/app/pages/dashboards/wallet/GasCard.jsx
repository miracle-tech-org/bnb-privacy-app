// Import Dependencies
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, useBalance, useWaitForTransactionReceipt } from "wagmi";
import { formatEther } from "viem";
import { BoltIcon, CheckCircleIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Badge, Button, Card } from "components/ui";
import { FormError } from "components/web3/SoftAlert";
import { targetChain } from "configs/chains.config";
import { api } from "lib/api";

// ----------------------------------------------------------------------

// The wallet's gas balance and, when it is too low, a free top-up from the app's faucet.
export function GasCard() {
  const { address } = useAccount();
  const queryClient = useQueryClient();

  const balance = useBalance({
    address,
    chainId: targetChain.id,
    query: { enabled: !!address },
  });
  const status = useQuery({
    queryKey: ["faucet", address],
    queryFn: () => api.faucetStatus(address),
    enabled: !!address,
  });

  const claim = useMutation({ mutationFn: () => api.claimFaucet(address) });
  const receipt = useWaitForTransactionReceipt({
    hash: claim.data?.txHash,
    chainId: targetChain.id,
  });

  // Once the drip is confirmed, refresh the balance and the faucet status
  useEffect(() => {
    if (receipt.isSuccess) {
      balance.refetch();
      queryClient.invalidateQueries({ queryKey: ["faucet", address] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receipt.isSuccess]);

  if (!address) return null;

  const symbol = balance.data?.symbol ?? targetChain.nativeCurrency.symbol;
  const value = balance.data ? Number(formatEther(balance.data.value)) : null;
  const minBalance = Number(status.data?.minBalance ?? 0.002);
  const low = value !== null && value < minBalance;
  const waiting = claim.isPending || (claim.isSuccess && receipt.isLoading);

  return (
    <Card className="px-4 pb-4 sm:px-5" data-testid="gas-panel">
      <div>
        <div className="flex items-center justify-between py-3">
          <h2 className="dark:text-dark-100 font-medium tracking-wide text-gray-800">
            Gas
          </h2>
          <Badge
            color={low ? "warning" : "success"}
            variant="soft"
            className="rounded-full"
          >
            {low ? "Low" : value === null ? "…" : "OK"}
          </Badge>
        </div>
        <div className="flex items-center gap-4">
          <div
            className={`${low ? "this:warning" : "this:success"} bg-this shadow-this/50 flex size-12 shrink-0 items-center justify-center rounded-xl text-white shadow-xl`}
          >
            <BoltIcon className="size-6" />
          </div>
          <div>
            <p className="dark:text-dark-100 text-xl font-semibold text-gray-800">
              {value === null ? "…" : `${value.toFixed(4)} ${symbol}`}
            </p>
            <p className="dark:text-dark-300 text-xs text-gray-400">
              Pays for transactions on {targetChain.name}
            </p>
          </div>
        </div>
      </div>

      {!low && value !== null && (
        <p className="text-xs-plus text-success dark:text-success-light mt-4 inline-flex items-center gap-1">
          <CheckCircleIcon className="size-4" /> enough for transactions
        </p>
      )}

      {low && (
        <div className="mt-4 space-y-3">
          <p>
            You need a little {symbol} to pay for transactions on{" "}
            {targetChain.name}.
          </p>

          {status.data?.eligible ? (
            <Button
              color="primary"
              className="h-10 w-full"
              onClick={() => claim.mutate()}
              disabled={waiting}
            >
              {claim.isPending
                ? "Sending…"
                : waiting
                  ? "Confirming…"
                  : `Get ${status.data.amount} ${symbol} free`}
            </Button>
          ) : (
            status.data && (
              <p className="text-xs-plus dark:text-dark-300 text-gray-400">
                {status.data.reason}
                {status.data.nextClaimAt &&
                  ` (next claim ${new Date(status.data.nextClaimAt).toLocaleString()})`}
              </p>
            )
          )}

          <FormError>{claim.isError && claim.error.message}</FormError>

          {status.data?.officialFaucet && (
            <p className="text-xs-plus dark:text-dark-300 text-gray-400">
              Or use the{" "}
              <a
                href={status.data.officialFaucet}
                target="_blank"
                rel="noreferrer"
                className="text-primary-600 dark:text-primary-400 hover:underline"
              >
                official BNB Chain faucet
              </a>
              .
            </p>
          )}
        </div>
      )}
      {receipt.isSuccess && (
        <p className="text-xs-plus text-success mt-2">
          Received! Your gas balance is updated.
        </p>
      )}
    </Card>
  );
}
