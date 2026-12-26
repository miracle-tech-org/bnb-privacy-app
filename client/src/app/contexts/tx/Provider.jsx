// Import Dependencies
import { useCallback } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useConfig, usePublicClient } from "wagmi";

// Local Imports
import { targetChain } from "configs/chains.config";
import { api, hasAuthToken } from "lib/api";
import { friendlyError } from "lib/errors";
import { ensureChain } from "lib/wallet";
import { TxContext } from "./context";
import { TxToast } from "./TxToast";

// ----------------------------------------------------------------------

// Runs a transaction with a visible status: "confirm in wallet" → "waiting" → "done" / "failed".
// Afterwards it logs the hash on the server (if signed in) and refreshes all on-chain data.

let nextId = 0;

export function TxProvider({ children }) {
  const publicClient = usePublicClient({ chainId: targetChain.id });
  const queryClient = useQueryClient();
  const config = useConfig();

  /**
   * @param title   What the user is doing, e.g. "Run payroll"
   * @param action  Server log category (see server ACTIONS), optional
   * @param send    async (setStep) => txHash. Call setStep("Encrypting…") to show progress.
   * @returns the receipt, or null if it failed (the error is shown in the toast)
   */
  const run = useCallback(
    async ({ title, action, send }) => {
      const id = `tx-${++nextId}`;
      let state = { title, status: "pending", text: "Confirm in your wallet…" };
      const show = (patch, duration = Infinity) => {
        state = { ...state, ...patch };
        toast.custom(() => <TxToast id={id} {...state} />, { id, duration });
      };

      show({});
      try {
        show({
          text: `Check your wallet: it should be on ${targetChain.name}…`,
        });
        await ensureChain(config);
        show({ text: "Confirm in your wallet…" });
        const hash = await send((text) => show({ text }));
        show({ text: "Waiting for the network…", hash });
        const receipt = await publicClient.waitForTransactionReceipt({ hash });
        if (receipt.status !== "success")
          throw new Error("The transaction failed on-chain.");
        show({ text: "Confirmed. Refreshing…" });
        // Log it before refreshing, so the activity list includes it. Best effort: never blocks on failure.
        if (action && hasAuthToken())
          await api.recordTransaction(hash, action).catch(() => {});
        await queryClient.invalidateQueries();
        // "Done" only once the screen shows the new on-chain state
        show({ status: "success", text: "Done" }, 4000);
        return receipt;
      } catch (e) {
        show({ status: "error", text: friendlyError(e) }, 9000);
        return null;
      }
    },
    [config, publicClient, queryClient],
  );

  return <TxContext value={{ run }}>{children}</TxContext>;
}
