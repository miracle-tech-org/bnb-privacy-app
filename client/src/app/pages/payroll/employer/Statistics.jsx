// Import Dependencies
import PropTypes from "prop-types";
import { EyeSlashIcon, GlobeAltIcon } from "@heroicons/react/24/outline";

// Local Imports
import EmployeesIcon from "assets/icons/employees.svg?react";
import PayrollIcon from "assets/icons/payroll.svg?react";
import PaidIcon from "assets/icons/paid.svg?react";
import TreasuryIcon from "assets/icons/treasury.svg?react";
import { Card } from "components/ui";
import { Secret } from "components/web3/Secret";

// ----------------------------------------------------------------------

// The company's key numbers, in the template's banking statistics tiles.
export function Statistics({
  employeeCount,
  totalSalaries,
  totalPaid,
  treasury,
}) {
  const tiles = [
    {
      label: "Employees",
      color: "primary",
      Icon: EmployeesIcon,
      value: <span className="text-2xl">{String(employeeCount)}</span>,
      hint: "Public",
      public: true,
    },
    {
      label: "Payroll per period",
      color: "warning",
      Icon: PayrollIcon,
      value: (
        <Secret
          handle={totalSalaries}
          testId="total-salaries"
          className="text-2xl"
        />
      ),
      hint: "You and your auditor",
    },
    {
      label: "Paid so far",
      color: "info",
      Icon: PaidIcon,
      value: (
        <Secret handle={totalPaid} testId="total-paid" className="text-2xl" />
      ),
      hint: "You and your auditor",
    },
    {
      label: "Treasury",
      color: "secondary",
      Icon: TreasuryIcon,
      value: (
        <Secret handle={treasury} testId="treasury" className="text-2xl" />
      ),
      hint: "Only you",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5 lg:gap-6">
      {tiles.map((t) => (
        <Card key={t.label} className="p-4 sm:p-5">
          <div
            className={`this:${t.color} bg-this/10 dark:bg-this-light/15 flex size-16 items-center justify-center rounded-2xl`}
          >
            <t.Icon className="size-11" aria-hidden="true" />
          </div>
          <p className="mt-6">{t.label}</p>
          <p className="dark:text-dark-100 mt-2 font-medium text-gray-800">
            {t.value}
          </p>
          <div
            className={`${t.public ? "this:info" : "this:success"} text-this dark:text-this-lighter mt-1.5 flex items-center gap-1 text-xs`}
          >
            {t.public ? (
              <GlobeAltIcon className="size-3.5 stroke-2" />
            ) : (
              <EyeSlashIcon className="size-3.5 stroke-2" />
            )}
            <span>{t.hint}</span>
          </div>
        </Card>
      ))}
    </div>
  );
}

Statistics.propTypes = {
  employeeCount: PropTypes.any,
  totalSalaries: PropTypes.string,
  totalPaid: PropTypes.string,
  treasury: PropTypes.string,
};
