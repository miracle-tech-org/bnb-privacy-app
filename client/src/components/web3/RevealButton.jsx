// Import Dependencies
import { ArrowPathIcon, LockOpenIcon } from "@heroicons/react/24/outline";
import { InformationCircleIcon } from "@heroicons/react/24/outline";
import PropTypes from "prop-types";
import clsx from "clsx";

// Local Imports
import { Button, Spinner } from "components/ui";
import { useDecrypt } from "app/contexts/decrypt/context";
import { isLocal } from "configs/chains.config";
import { SoftAlert } from "./SoftAlert";

// ----------------------------------------------------------------------

const STAGE_LABEL = {
  loading: "Preparing…",
  sign: "Confirm in your wallet…",
  decrypt: "Decrypting…",
};

/**
 * The decrypt button used on every role page.
 * loadError + onRetry: the encrypted values could not be read; the button then offers a retry instead of
 * waiting forever.
 */
export function RevealButton({
  onReveal,
  label = "Reveal amounts",
  testId = "reveal",
  ready = true,
  loadError,
  onRetry,
  variant,
  unstyled,
  className,
}) {
  const { pending, stage, unlocked } = useDecrypt();
  const failed = !ready && loadError && onRetry;
  const busy = pending || (!ready && !failed);

  return (
    <Button
      color={variant || unstyled ? undefined : failed ? "warning" : "primary"}
      variant={variant}
      unstyled={unstyled}
      onClick={failed ? onRetry : onReveal}
      disabled={busy}
      data-testid={testId}
      data-stage={stage ?? (pending ? "queued" : "idle")}
      title="Decrypts in your browser. Free, no transaction."
      className={clsx(
        "h-9 gap-2",
        // Styled buttons stay on one line; unstyled ones (on the narrow balance card) may wrap
        !unstyled && "whitespace-nowrap",
        className,
      )}
    >
      {busy ? (
        <Spinner className="size-4 border-2 border-current border-r-transparent" />
      ) : failed ? (
        <ArrowPathIcon className="size-4.5" />
      ) : (
        <LockOpenIcon className="size-4.5" />
      )}
      <span>
        {pending
          ? (STAGE_LABEL[stage] ?? "Decrypting…")
          : ready
            ? label
            : failed
              ? "Couldn’t load: retry"
              : "Loading encrypted values…"}
      </span>
      {!unlocked && !pending && ready && (
        <span className="text-xs font-normal opacity-80">
          (1 signature / day)
        </span>
      )}
    </Button>
  );
}

RevealButton.propTypes = {
  onReveal: PropTypes.func,
  label: PropTypes.string,
  testId: PropTypes.string,
  ready: PropTypes.bool,
  loadError: PropTypes.any,
  onRetry: PropTypes.func,
  variant: PropTypes.string,
  unstyled: PropTypes.bool,
  className: PropTypes.string,
};

/**
 * Decrypt status for a page: explains the wallet's "Decryption" request while it is open, and shows a
 * failed decryption with a dismiss link. Place it at the top of the page grid.
 */
export function DecryptNotice() {
  const { stage, error, clearError } = useDecrypt();
  if (stage === "sign")
    return (
      <SoftAlert
        color="info"
        Icon={InformationCircleIcon}
        role="status"
        data-testid="permit-hint"
        className="col-span-12"
      >
        Your wallet shows a <strong>“Decryption”</strong> signature request from
        Zama’s protocol. It is free, sends no transaction and moves no funds: it
        lets this browser read your own encrypted amounts for 24 hours.
        {isLocal && (
          <>
            {" "}
            On the local test chain MetaMask may label it{" "}
            <em>“Risk signals detected”</em>, because chain ID 31337 is
            registered to another network. That label does not appear on BSC
            testnet.
          </>
        )}
      </SoftAlert>
    );
  if (!error) return null;
  return (
    <SoftAlert color="error" className="col-span-12">
      <div className="flex items-start justify-between gap-3">
        <span>{error}</span>
        <button
          type="button"
          className="shrink-0 text-xs font-medium underline"
          onClick={clearError}
        >
          Dismiss
        </button>
      </div>
    </SoftAlert>
  );
}
