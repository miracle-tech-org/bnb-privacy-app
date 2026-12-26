// Import Dependencies
import PropTypes from "prop-types";
import { Link } from "react-router";

// Local Imports
import { explorerTxUrl } from "configs/chains.config";
import { shortAddress } from "lib/format";

// ----------------------------------------------------------------------

const linkClass =
  "font-mono text-xs text-primary-600 hover:underline dark:text-primary-400";

/** A transaction hash, linked to BscScan on testnet or to the built-in explorer locally. */
export function TxHash({ hash }) {
  if (!hash) return null;
  const url = explorerTxUrl(hash);
  if (url?.startsWith("/"))
    return (
      <Link to={url} className={linkClass}>
        {shortAddress(hash)}
      </Link>
    );
  if (url)
    return (
      <a href={url} target="_blank" rel="noreferrer" className={linkClass}>
        {shortAddress(hash)}
      </a>
    );
  return <code className="font-mono text-xs">{shortAddress(hash)}</code>;
}

TxHash.propTypes = {
  hash: PropTypes.string,
};
