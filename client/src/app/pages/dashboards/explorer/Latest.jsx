// Import Dependencies
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { CubeIcon, DocumentTextIcon } from "@heroicons/react/24/outline";

// Local Imports
import { SectionCard } from "./ui";
import { StatCard } from "./ui";
import { AddrLink, Failed, Loading } from "./bits";
import { CONTRACTS, RECENT_BLOCKS, chainId } from "./decode";
import { TxTable } from "./TxTable";

// ----------------------------------------------------------------------

export function Latest() {
  const client = usePublicClient({ chainId });
  const latest = useQuery({
    queryKey: ["explorer", "latest"],
    refetchInterval: 3000,
    queryFn: async () => {
      const head = await client.getBlockNumber();
      const numbers = [];
      for (let n = head; n >= 0n && numbers.length < RECENT_BLOCKS; n--)
        numbers.push(n);
      const blocks = await Promise.all(
        numbers.map((n) =>
          client.getBlock({ blockNumber: n, includeTransactions: true }),
        ),
      );
      return { head, blocks };
    },
  });

  if (latest.isError)
    return (
      <Failed>
        Can&apos;t reach the local chain. Is `npm run chain` running?
      </Failed>
    );
  if (!latest.data) return <Loading />;
  const txs = latest.data.blocks.flatMap((b) =>
    b.transactions.map((t) => ({ ...t, timestamp: b.timestamp })),
  );

  return (
    <>
      <div className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5 lg:gap-6">
        <StatCard
          label="Latest block"
          hint="Updates every 3 seconds"
          Icon={CubeIcon}
        >
          <Link
            to={`/dashboards/explorer?block=${latest.data.head}`}
            className="hover:underline"
          >
            #{String(latest.data.head)}
          </Link>
        </StatCard>
        {CONTRACTS.map((c) => (
          <StatCard
            key={c.address}
            label={c.name}
            Icon={DocumentTextIcon}
            hint="Contract"
          >
            <span className="text-base">
              <AddrLink address={c.address} plain />
            </span>
          </StatCard>
        ))}
      </div>
      <SectionCard
        title={`Transactions in the last ${latest.data.blocks.length} blocks`}
        className="col-span-12"
      >
        <TxTable txs={txs} />
      </SectionCard>
    </>
  );
}
