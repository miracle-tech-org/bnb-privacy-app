// Import Dependencies
import PropTypes from "prop-types";
import { EyeIcon, LockClosedIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Card } from "components/ui";
import { TxHash } from "components/web3/TxHash";
import { shortAddress } from "lib/format";

// ----------------------------------------------------------------------

/** The last transfer as anyone watching the chain sees it. */
export function PublicView({ transfer }) {
  const rows = [
    [
      "From",
      <code key="f" className="font-mono text-xs">
        {shortAddress(transfer.from)}
      </code>,
    ],
    [
      "To",
      <code key="t" className="font-mono text-xs">
        {shortAddress(transfer.to)}
      </code>,
    ],
    [
      "Amount",
      <span key="a" className="inline-flex items-center gap-1">
        <LockClosedIcon className="size-3.5 text-gray-400" />
        <code className="font-mono text-xs">
          {shortAddress(transfer.encryptedAmount)}
        </code>
        <span className="dark:text-dark-300 text-xs text-gray-400">
          (encrypted handle)
        </span>
      </span>,
    ],
    ["Transaction", <TxHash key="h" hash={transfer.hash} />],
  ];
  return (
    <Card className="px-4 pb-4 sm:px-5" data-testid="public-view">
      <div className="flex items-center gap-3 py-3">
        <div className="this:info bg-this/10 text-this dark:bg-this-light/15 dark:text-this-light flex size-9 items-center justify-center rounded-lg">
          <EyeIcon className="size-5" />
        </div>
        <div>
          <h2 className="dark:text-dark-100 font-medium tracking-wide text-gray-800">
            What everyone else sees on-chain
          </h2>
          <p className="dark:text-dark-300 text-xs text-gray-400">
            Your last transfer, as a block explorer shows it
          </p>
        </div>
      </div>
      <dl className="divide-gray-150 dark:divide-dark-500 divide-y text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between py-2">
            <dt className="dark:text-dark-300 text-gray-500">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

PublicView.propTypes = {
  transfer: PropTypes.object.isRequired,
};
