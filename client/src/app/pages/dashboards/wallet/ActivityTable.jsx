// Import Dependencies
import { createColumnHelper } from "@tanstack/react-table";

// Local Imports
import { DataTable } from "components/shared/table/DataTable";
import {
  ActionCell,
  ActivityCell,
  DateCell,
} from "components/web3/ActivityCells";
import { TxHash } from "components/web3/TxHash";
import { useActivity } from "hooks/useActivity";

// ----------------------------------------------------------------------

const columnHelper = createColumnHelper();

const columns = [
  columnHelper.accessor((row) => row.action, {
    id: "activity",
    header: "Activity",
    cell: ActivityCell,
  }),
  columnHelper.accessor((row) => row.action, {
    id: "action",
    header: "Type",
    cell: ActionCell,
  }),
  columnHelper.accessor((row) => row.createdAt, {
    id: "date",
    header: "Date",
    cell: DateCell,
  }),
  columnHelper.accessor((row) => row.txHash, {
    id: "tx",
    header: "Transaction",
    enableSorting: false,
    cell: ({ getValue }) => <TxHash hash={getValue()} />,
    meta: { align: "right" },
  }),
];

// The wallet's own transactions. Only hashes and kinds are logged: amounts never leave the browser.
export function ActivityTable() {
  const activity = useActivity();
  return (
    <DataTable
      title="Your Activity"
      testId="tx-list"
      data={activity.data ?? []}
      columns={columns}
      pageSize={5}
      empty={
        <p className="dark:text-dark-300 text-gray-400">
          {activity.isLoading ? "Loading…" : "No transactions yet."}
        </p>
      }
    />
  );
}
