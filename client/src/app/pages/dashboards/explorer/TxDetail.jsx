// Import Dependencies
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { formatEther } from "viem";
import { LockClosedIcon } from "@heroicons/react/20/solid";

// Local Imports
import { Badge } from "components/ui";
import { SectionCard } from "./ui";
import { formatDate, shortAddress } from "lib/format";
import { AddrLink, Failed, KeyValue, Loading, Row } from "./bits";
import { chainId, contractAt, decodeCall, decodeLog, symbol } from "./decode";

// ----------------------------------------------------------------------

export function TxDetail({ hash }) {
  const client = usePublicClient({ chainId });
  const q = useQuery({
    queryKey: ["explorer", "tx", hash],
    queryFn: async () => {
      const [tx, receipt] = await Promise.all([
        client.getTransaction({ hash }),
        client.getTransactionReceipt({ hash }).catch(() => null),
      ]);
      const block = await client.getBlock({ blockNumber: tx.blockNumber });
      return { tx, receipt, timestamp: block.timestamp };
    },
  });
  if (q.isError) return <Failed>Transaction not found on this chain.</Failed>;
  if (!q.data) return <Loading />;
  const { tx, receipt, timestamp } = q.data;
  const call = decodeCall(tx);

  return (
    <>
      <SectionCard
        title="Transaction"
        className="col-span-12"
        testId="explorer-tx"
      >
        <KeyValue>
          <Row label="Hash">
            <code className="font-mono text-xs">{tx.hash}</code>
          </Row>
          <Row label="Status">
            {receipt?.status === "success" ? (
              <Badge variant="soft" color="success">
                Success
              </Badge>
            ) : (
              <Badge variant="soft" color="error">
                Failed
              </Badge>
            )}
          </Row>
          <Row label="Block">
            <Link
              to={`/dashboards/explorer?block=${tx.blockNumber}`}
              className="text-primary-600 dark:text-primary-400 hover:underline"
            >
              {String(tx.blockNumber)}
            </Link>{" "}
            <span className="text-xs text-gray-400">
              · {formatDate(timestamp)}
            </span>
          </Row>
          <Row label="From">
            <AddrLink address={tx.from} full />
          </Row>
          <Row label="To">
            {tx.to ? (
              <AddrLink address={tx.to} full />
            ) : (
              <>
                New contract{" "}
                <AddrLink address={receipt?.contractAddress} full />
              </>
            )}
          </Row>
          <Row label="Value">
            {formatEther(tx.value)} {symbol}
          </Row>
          <Row label="Gas used">
            {receipt ? Number(receipt.gasUsed).toLocaleString("en-US") : "—"}
            <span className="text-xs text-gray-400"> · nonce {tx.nonce}</span>
          </Row>
        </KeyValue>
      </SectionCard>

      <SectionCard
        title={`Call: ${call.method}`}
        className="col-span-12 lg:col-span-6"
      >
        {call.inputs?.length ? (
          <KeyValue>
            {call.inputs.map((input, i) => (
              <Row
                key={input.name || i}
                label={`${input.name} (${input.internalType ?? input.type})`}
              >
                <Value input={input} value={call.args[i]} />
              </Row>
            ))}
          </KeyValue>
        ) : call.inputs ? (
          <p className="text-sm text-gray-400">No arguments.</p>
        ) : (
          <details>
            <summary className="cursor-pointer text-xs text-gray-500">
              Input data ({(tx.input.length - 2) / 2} bytes)
            </summary>
            <code className="mt-2 block font-mono text-xs break-all">
              {tx.input}
            </code>
          </details>
        )}
      </SectionCard>

      <Events logs={receipt?.logs ?? []} />
    </>
  );
}

/** App events first; Zama's internal events (FHE operations, ACL grants) folded away. */
function Events({ logs }) {
  const app = logs.filter((l) => contractAt(l.address));
  const zama = logs.filter((l) => !contractAt(l.address));
  return (
    <SectionCard
      title={`Events (${app.length})`}
      className="col-span-12 lg:col-span-6"
    >
      {!app.length ? (
        <p className="text-sm text-gray-400">No app events.</p>
      ) : (
        <ol className="space-y-3">
          {app.map((log) => (
            <EventItem key={log.logIndex} log={log} />
          ))}
        </ol>
      )}
      {zama.length > 0 && (
        <details className="mt-4">
          <summary className="dark:text-dark-300 cursor-pointer text-xs text-gray-500">
            + {zama.length} internal Zama events (encrypted operations and
            access grants, no amounts)
          </summary>
          <ol className="mt-3 space-y-3">
            {zama.map((log) => (
              <EventItem key={log.logIndex} log={log} />
            ))}
          </ol>
        </details>
      )}
    </SectionCard>
  );
}

function EventItem({ log }) {
  const ev = decodeLog(log);
  return (
    <li className="dark:border-dark-500 rounded-lg border border-gray-200 p-3 text-sm">
      <div>
        <strong className="dark:text-dark-100 text-gray-800">
          {ev.name ?? "Event"}
        </strong>{" "}
        <span className="text-xs text-gray-400">from</span>{" "}
        <AddrLink address={log.address} />
      </div>
      {ev.name ? (
        ev.inputs.length > 0 && (
          <div className="mt-2 space-y-1 text-xs">
            {ev.inputs.map((input) => (
              <div key={input.name} className="break-all">
                <span className="text-gray-400">{input.name}:</span>{" "}
                <Value input={input} value={ev.args[input.name]} />
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="mt-1 text-xs text-gray-400">
          Internal Zama event (encrypted-computation bookkeeping)
        </div>
      )}
    </li>
  );
}

/** Renders one decoded value. Encrypted types are labeled: that's all the public ever gets. */
function Value({ input, value }) {
  const t = input.internalType ?? input.type;
  if (/euint|ebool|eaddress/i.test(t))
    return (
      <span className="inline-flex items-center gap-1">
        <Badge variant="soft" color="warning" className="gap-1 text-xs">
          <LockClosedIcon className="size-3" /> encrypted
        </Badge>
        <code className="font-mono text-xs">{shortAddress(value)}</code>
      </span>
    );
  if (input.type === "bytes")
    return (
      <span className="text-xs text-gray-400">
        {value === "0x"
          ? "empty"
          : `${(value.length - 2) / 2} bytes${/proof/i.test(input.name) ? " (input proof)" : ""}`}
      </span>
    );
  if (input.type === "address") return <AddrLink address={value} />;
  if (input.type === "address[]")
    return (
      <span className="flex flex-wrap gap-2">
        {value.map((a) => (
          <AddrLink key={a} address={a} />
        ))}
      </span>
    );
  if (/^uint(48|64)$/.test(input.type) && /until|at$|time/i.test(input.name))
    return (
      <span>
        {String(value)}{" "}
        <span className="text-xs text-gray-400">({formatDate(value)})</span>
      </span>
    );
  if (typeof value === "bigint") return <span>{String(value)}</span>;
  if (Array.isArray(value))
    return (
      <code className="font-mono text-xs">
        {JSON.stringify(value, (_, v) =>
          typeof v === "bigint" ? String(v) : v,
        )}
      </code>
    );
  return <span>{String(value)}</span>;
}
