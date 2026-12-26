// Import Dependencies
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Button } from "components/ui";
import { SectionCard } from "./ui";
import { formatDate } from "lib/format";
import { Failed, KeyValue, Loading, Row } from "./bits";
import { chainId } from "./decode";
import { TxTable } from "./TxTable";

// ----------------------------------------------------------------------

export function BlockDetail({ number }) {
  const client = usePublicClient({ chainId });
  const q = useQuery({
    queryKey: ["explorer", "block", number],
    queryFn: () =>
      client.getBlock({
        blockNumber: BigInt(number),
        includeTransactions: true,
      }),
  });
  if (q.isError) return <Failed>Block not found.</Failed>;
  if (!q.data) return <Loading />;
  const b = q.data;
  const n = Number(b.number);

  return (
    <>
      <SectionCard
        title={`Block #${n}`}
        className="col-span-12"
        actions={
          <>
            {n > 0 && (
              <Button
                component={Link}
                to={`/dashboards/explorer?block=${n - 1}`}
                variant="outlined"
                className="text-xs-plus h-8 gap-1 px-3"
              >
                <ChevronLeftIcon className="size-4" /> Previous
              </Button>
            )}
            <Button
              component={Link}
              to={`/dashboards/explorer?block=${n + 1}`}
              variant="outlined"
              className="text-xs-plus h-8 gap-1 px-3"
            >
              Next <ChevronRightIcon className="size-4" />
            </Button>
          </>
        }
      >
        <KeyValue>
          <Row label="Time">{formatDate(b.timestamp)}</Row>
          <Row label="Hash">
            <code className="font-mono text-xs">{b.hash}</code>
          </Row>
          <Row label="Gas used">
            {Number(b.gasUsed).toLocaleString("en-US")}
          </Row>
        </KeyValue>
      </SectionCard>
      <SectionCard
        title={`Transactions (${b.transactions.length})`}
        className="col-span-12"
      >
        <TxTable
          txs={b.transactions.map((t) => ({ ...t, timestamp: b.timestamp }))}
        />
      </SectionCard>
    </>
  );
}
