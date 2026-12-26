// Import Dependencies
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import PropTypes from "prop-types";
import { usePublicClient } from "wagmi";
import { BanknotesIcon, LockClosedIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Avatar, Badge } from "components/ui";
import { DataTable } from "components/shared/table/DataTable";
import { TxHash } from "components/web3/TxHash";
import { FROM_BLOCK } from "configs/contracts.config";
import { getContractEventsChunked } from "lib/logs";
import { api } from "lib/api";
import { formatDate } from "lib/format";
import { chainId, payroll } from "../shared";

// ----------------------------------------------------------------------

const columnHelper = createColumnHelper();

const columns = [
  columnHelper.accessor((row) => Number(row.runId), {
    id: "run",
    header: "Run",
    cell: ({ getValue }) => (
      <div className="flex items-center gap-3">
        <Avatar
          size={9}
          initialColor="primary"
          classNames={{ display: "rounded-lg" }}
        >
          <BanknotesIcon className="size-5" />
        </Avatar>
        <span className="dark:text-dark-100 font-medium text-gray-800">
          #{getValue()}
        </span>
      </div>
    ),
  }),
  columnHelper.accessor((row) => Number(row.time ?? 0), {
    id: "when",
    header: "When",
    cell: ({ row }) => formatDate(row.original.time),
  }),
  columnHelper.accessor((row) => row.to - row.from, {
    id: "paid",
    header: "Employees paid",
    cell: ({ getValue }) => (
      <div className="flex items-center gap-2">
        <span>{getValue()}</span>
        <Badge variant="soft" color="success" className="gap-1 rounded-full">
          <LockClosedIcon className="size-3" />
          amounts encrypted
        </Badge>
      </div>
    ),
  }),
  columnHelper.accessor((row) => row.hash, {
    id: "tx",
    header: "Transaction",
    enableSorting: false,
    cell: ({ getValue }) => <TxHash hash={getValue()} />,
    meta: { align: "right" },
  }),
];

export function PayrollHistory({ companyId }) {
  const publicClient = usePublicClient({ chainId });
  const history = useQuery({
    queryKey: ["payroll-history", String(companyId)],
    queryFn: async () => {
      // The API's event index first; reading the chain directly is the fallback.
      try {
        return await api.listRuns(String(companyId));
      } catch {
        /* API offline: read the logs below */
      }
      const logs = await getContractEventsChunked(
        publicClient,
        { ...payroll, eventName: "PayrollRun", args: { companyId } },
        FROM_BLOCK,
      );
      const blocks = await Promise.all(
        [...new Set(logs.map((l) => l.blockNumber))].map((n) =>
          publicClient.getBlock({ blockNumber: n }),
        ),
      );
      const time = Object.fromEntries(
        blocks.map((b) => [String(b.number), b.timestamp]),
      );
      return logs
        .map((l) => ({
          runId: l.args.runId,
          from: Number(l.args.from),
          to: Number(l.args.to),
          hash: l.transactionHash,
          time: time[String(l.blockNumber)],
        }))
        .reverse();
    },
  });

  return (
    <DataTable
      title="Payroll History"
      testId="history"
      data={history.data ?? []}
      columns={columns}
      pageSize={5}
      searchable={false}
      empty={
        <p className="dark:text-dark-300 text-gray-400">
          {history.isLoading ? "Loading…" : "No payroll runs yet."}
        </p>
      }
    />
  );
}

PayrollHistory.propTypes = {
  companyId: PropTypes.any,
};
