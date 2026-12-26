// Import Dependencies
import { createColumnHelper } from "@tanstack/react-table";
import PropTypes from "prop-types";
import { zeroHash } from "viem";
import { UserPlusIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Avatar, Button } from "components/ui";
import { DataTable } from "components/shared/table/DataTable";
import { CopyAddress } from "components/web3/CopyAddress";
import { Secret } from "components/web3/Secret";
import { useDisclosure } from "hooks";
import { formatDate } from "lib/format";
import { AddEmployeeModal } from "./AddEmployeeModal";
import { RowActions } from "./RowActions";

// ----------------------------------------------------------------------

const columnHelper = createColumnHelper();

function EmployeeCell({ row }) {
  const e = row.original;
  const name = e.label?.name || "Unnamed";
  return (
    <div className="flex items-center gap-3">
      <Avatar
        size={9}
        name={name}
        initialColor="auto"
        classNames={{ display: "text-xs-plus" }}
      />
      <div className="min-w-0">
        <p className="dark:text-dark-100 font-medium text-gray-800">
          {name}
          {e.label?.role && (
            <span className="dark:text-dark-300 text-xs font-normal text-gray-400 ltr:ml-1.5 rtl:mr-1.5">
              {e.label.role}
            </span>
          )}
        </p>
        <CopyAddress
          value={e.address}
          className="dark:text-dark-300 mt-0.5 text-xs text-gray-400"
        />
      </div>
    </div>
  );
}

function SalaryCell({ row }) {
  return (
    <Secret
      handle={row.original.salary}
      testId="row-salary"
      className="dark:text-dark-100 font-medium text-gray-800"
    />
  );
}

function PayslipCell({ row }) {
  const e = row.original;
  return (
    <div>
      <Secret
        handle={
          e.lastPayslip && e.lastPayslip !== zeroHash ? e.lastPayslip : null
        }
        testId="row-payslip"
      />
      <p className="dark:text-dark-300 text-xs text-gray-400">
        {formatDate(e.lastPaidAt)}
      </p>
    </div>
  );
}

const cellProps = { row: PropTypes.object };
EmployeeCell.propTypes = cellProps;
SalaryCell.propTypes = cellProps;
PayslipCell.propTypes = cellProps;

const columns = [
  columnHelper.accessor(
    (row) => `${row.label?.name ?? ""} ${row.label?.role ?? ""} ${row.address}`,
    { id: "employee", header: "Employee", cell: EmployeeCell },
  ),
  columnHelper.display({
    id: "salary",
    header: "Salary per period",
    cell: SalaryCell,
  }),
  columnHelper.display({
    id: "payslip",
    header: "Last payslip",
    cell: PayslipCell,
  }),
  columnHelper.display({ id: "actions", header: "", cell: RowActions }),
];

// Names and roles are private notes stored off-chain; salaries are encrypted on-chain.
export function EmployeesTable({ companyId, address, rows }) {
  const [isOpen, { open, close }] = useDisclosure(false);
  return (
    <>
      <DataTable
        title="Employees"
        testId="employees"
        rowTestId="employee-row"
        data={rows}
        columns={columns}
        meta={{ companyId }}
        toolbar={
          <Button
            color="primary"
            className="text-xs-plus h-8 gap-2 px-3"
            onClick={open}
          >
            <UserPlusIcon className="size-4" />
            <span>Add employee</span>
          </Button>
        }
        empty={
          <div>
            <p className="dark:text-dark-300 text-gray-400">
              No employees yet.
            </p>
            <Button
              variant="soft"
              color="primary"
              className="mt-3"
              onClick={open}
            >
              Add your first employee
            </Button>
          </div>
        }
      />
      <AddEmployeeModal
        isOpen={isOpen}
        close={close}
        companyId={companyId}
        address={address}
      />
    </>
  );
}

EmployeesTable.propTypes = {
  companyId: PropTypes.any,
  address: PropTypes.string,
  rows: PropTypes.array,
};
