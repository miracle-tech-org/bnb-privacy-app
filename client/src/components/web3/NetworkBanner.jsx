// Import Dependencies
import { useEffect, useState } from "react";
import { useAccount, useConfig } from "wagmi";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Button } from "components/ui";
import { targetChain } from "configs/chains.config";
import { friendlyError } from "lib/errors";
import { ensureChain, isWrongChain } from "lib/wallet";
import { SoftAlert } from "./SoftAlert";

// ----------------------------------------------------------------------

/** Shown above every page while the connected wallet is on another network, with a one-click switch. */
export function NetworkBanner() {
  const config = useConfig();
  const { chainId, isConnected } = useAccount();
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => setError(null), [chainId]);

  if (!isConnected || !isWrongChain(chainId)) return null;

  async function switchNow() {
    setSwitching(true);
    setError(null);
    try {
      await ensureChain(config);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div className="px-(--margin-x) pt-5 lg:pt-6">
      <SoftAlert
        color="warning"
        Icon={ExclamationTriangleIcon}
        role="alert"
        data-testid="wrong-network"
      >
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex-1">
            Your wallet is on another network. BNB Privacy runs on{" "}
            <strong>{targetChain.name}</strong>.
          </p>
          <Button
            color="warning"
            className="h-8 px-3 text-xs"
            onClick={switchNow}
            disabled={switching}
            data-testid="switch-network"
          >
            {switching
              ? "Confirm in your wallet…"
              : `Switch to ${targetChain.name}`}
          </Button>
        </div>
        {error && <p className="error mt-2 text-xs">{error}</p>}
      </SoftAlert>
    </div>
  );
}
