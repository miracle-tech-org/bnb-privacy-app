// Import Dependencies
import { Link } from "react-router";
import { formatEther } from "viem";

// Local Imports
import { Badge, Td, Tr } from "components/ui";
import { DataTable, rowClass } from "./ui";
import { shortAddress } from "lib/format";
import { AddrLink } from "./bits";
import { age, decodeCall, symbol } from "./decode";

// ----------------------------------------------------------------------

export function TxTable({ txs }) {
  if (!txs.length)
    return (
      <p className="dark:text-dark-300 py-6 text-center text-sm text-gray-400">
        No transactions.
      </p>
    );

  return (
    <div className="-mx-4 sm:-mx-5">
      <DataTable
        columns={["Tx", "Method", "Block", "Age", "From", "To", "Value"]}
        testId="explorer-txs"
      >
        {txs.map((t) => (
          <Tr key={t.hash} className={rowClass}>
            <Td className="ltr:pl-4 sm:ltr:pl-5">
              <Link
                to={`/dashboards/explorer?tx=${t.hash}`}
                className="text-primary-600 dark:text-primary-400 font-mono text-xs hover:underline"
              >
                {shortAddress(t.hash)}
              </Link>
            </Td>
            <Td>
              <Badge variant="soft" color="info" className="text-xs">
                {decodeCall(t).method}
              </Badge>
            </Td>
            <Td>
              <Link
                to={`/dashboards/explorer?block=${t.blockNumber}`}
                className="hover:underline"
              >
                {String(t.blockNumber)}
              </Link>
            </Td>
            <Td className="dark:text-dark-300 text-xs whitespace-nowrap text-gray-400">
              {age(t.timestamp)}
            </Td>
            <Td>
              <AddrLink address={t.from} />
            </Td>
            <Td>
              {t.to ? (
                <AddrLink address={t.to} />
              ) : (
                <span className="text-xs text-gray-400">new contract</span>
              )}
            </Td>
            <Td className="text-xs whitespace-nowrap ltr:pr-4 sm:ltr:pr-5">
              {t.value ? `${formatEther(t.value)} ${symbol}` : "0"}
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
