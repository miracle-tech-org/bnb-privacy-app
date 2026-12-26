// Import Dependencies
import { LockClosedIcon } from "@heroicons/react/20/solid";
import PropTypes from "prop-types";
import clsx from "clsx";

// Local Imports
import { useDecrypt } from "app/contexts/decrypt/context";
import { formatAmount } from "lib/format";

// ----------------------------------------------------------------------

/**
 * An encrypted amount: the clear value once this wallet has decrypted it, otherwise a lock.
 * Inherits the surrounding text color, so it works on colored cards too.
 */
export function Secret({ handle, unit = "cUSD", testId, className }) {
  const { values } = useDecrypt();
  if (!handle)
    return (
      <span className={clsx("opacity-60", className)} data-testid={testId}>
        —
      </span>
    );

  const value = values.get(handle);
  if (value === undefined)
    return (
      <span
        className={clsx("inline-flex items-center gap-1 opacity-60", className)}
        title={`Encrypted handle ${handle}`}
        data-testid={testId}
      >
        <LockClosedIcon className="size-[0.9em] shrink-0" />
        <span>Encrypted</span>
      </span>
    );

  return (
    <span className={className} data-testid={testId}>
      {formatAmount(value)}
      {unit && (
        <span className="text-[0.7em] font-normal opacity-70"> {unit}</span>
      )}
    </span>
  );
}

Secret.propTypes = {
  handle: PropTypes.string,
  unit: PropTypes.string,
  testId: PropTypes.string,
  className: PropTypes.string,
};

/** A value nobody in this role may decrypt, by design. */
export function Hidden({ reason }) {
  return (
    <span
      className="dark:text-dark-300 inline-flex items-center gap-1 text-xs text-gray-400"
      title={reason}
    >
      <LockClosedIcon className="size-3.5" />
      Not visible to you
    </span>
  );
}

Hidden.propTypes = {
  reason: PropTypes.string,
};
