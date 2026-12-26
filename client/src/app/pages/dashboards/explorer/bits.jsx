// Import Dependencies
import { Link } from "react-router";

// Local Imports
import { Skeleton } from "components/ui";
import { SoftAlert } from "components/web3/SoftAlert";
import { shortAddress } from "lib/format";
import { nameOf } from "./decode";

// ----------------------------------------------------------------------

/** Two-column key/value list, BscScan style. */
export function KeyValue({ children }) {
  return (
    <dl className="divide-gray-150 dark:divide-dark-500 divide-y text-sm">
      {children}
    </dl>
  );
}

export function Row({ label, children }) {
  return (
    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="dark:text-dark-300 text-gray-500">{label}</dt>
      <dd className="dark:text-dark-100 min-w-0 break-all text-gray-800">
        {children}
      </dd>
    </div>
  );
}

export function AddrLink({ address, full, plain }) {
  if (!address) return null;
  const name = !plain && nameOf(address);
  return (
    <Link
      to={`/dashboards/explorer?address=${address}`}
      className="text-primary-600 dark:text-primary-400 hover:underline"
      title={address}
    >
      {name ? (
        <span className="text-xs-plus font-medium">{name}</span>
      ) : (
        <code className="font-mono text-xs">
          {full ? address : shortAddress(address)}
        </code>
      )}
    </Link>
  );
}

export function Loading() {
  return (
    <div className="col-span-12 space-y-3">
      <Skeleton className="h-24 rounded-lg" />
      <Skeleton className="h-64 rounded-lg" />
    </div>
  );
}

export function Failed({ children }) {
  return (
    <SoftAlert color="error" className="col-span-12">
      {children}
    </SoftAlert>
  );
}
