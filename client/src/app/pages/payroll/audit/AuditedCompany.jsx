// Import Dependencies
import PropTypes from "prop-types";
import { useReadContract } from "wagmi";
import {
  BanknotesIcon,
  CalculatorIcon,
  ClockIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";

// Local Imports
import { WalletAvatar } from "components/web3/WalletAvatar";
import { Avatar, Badge, Card } from "components/ui";
import { CopyAddress } from "components/web3/CopyAddress";
import { Hidden, Secret } from "components/web3/Secret";
import { formatDate } from "lib/format";
import { TryDecrypt } from "./TryDecrypt";
import { payroll } from "../shared";

// ----------------------------------------------------------------------

function Stat({ label, hint, Icon, color, children }) {
  return (
    <div className="dark:bg-dark-800 rounded-lg bg-gray-100 p-3">
      <div className="flex justify-between gap-1">
        <div className="dark:text-dark-100 text-xl font-semibold text-gray-800">
          {children}
        </div>
        <Icon
          className={`this:${color} text-this dark:text-this-light size-5`}
        />
      </div>
      <p className="text-xs-plus mt-1">{label}</p>
      {hint && (
        <p className="dark:text-dark-300 text-xs text-gray-400">{hint}</p>
      )}
    </div>
  );
}

Stat.propTypes = {
  label: PropTypes.string,
  hint: PropTypes.string,
  Icon: PropTypes.elementType,
  color: PropTypes.string,
  children: PropTypes.node,
};

export function AuditedCompany({ id, company, totals }) {
  const [totalSalaries, totalPaid] = totals ?? [];
  const staff = useReadContract({
    ...payroll,
    functionName: "getStaff",
    args: [id],
  });

  return (
    <Card
      className="col-span-12 px-4 pb-4 sm:px-5"
      data-testid="audited-company"
    >
      <div className="flex items-center justify-between gap-3 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            size={10}
            name={company.name}
            initialColor="auto"
            classNames={{ display: "rounded-lg" }}
          />
          <div className="min-w-0">
            <h2 className="dark:text-dark-100 truncate font-medium tracking-wide text-gray-800">
              {company.name}
            </h2>
            <CopyAddress
              value={company.owner}
              className="dark:text-dark-300 text-xs text-gray-400"
            />
          </div>
        </div>
        <Badge color="info" variant="soft" className="rounded-full">
          Auditor access
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Payroll per period" Icon={CalculatorIcon} color="warning">
          <Secret handle={totalSalaries} testId="audit-total" />
        </Stat>
        <Stat label="Paid so far" Icon={BanknotesIcon} color="info">
          <Secret handle={totalPaid} testId="audit-paid" />
        </Stat>
        <Stat label="Employees" Icon={UsersIcon} color="primary">
          {String(company.employeeCount)}
        </Stat>
        <Stat
          label="Payroll runs"
          hint={`Last: ${formatDate(company.lastRunAt)}`}
          Icon={ClockIcon}
          color="secondary"
        >
          {String(company.runCount)}
        </Stat>
      </div>

      <h3 className="dark:text-dark-100 mt-5 font-medium tracking-wide text-gray-800">
        Individual Salaries
      </h3>
      <div className="mt-2 space-y-3">
        {(staff.data ?? []).map((who) => (
          <div key={who} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <WalletAvatar size={8} address={who} iconClassName="size-4.5" />
              <CopyAddress
                value={who}
                className="dark:text-dark-100 text-gray-800"
              />
            </div>
            <Hidden reason="Auditors can verify totals only" />
          </div>
        ))}
      </div>
      {staff.data?.length > 0 && (
        <TryDecrypt companyId={id} employee={staff.data[0]} />
      )}
    </Card>
  );
}

AuditedCompany.propTypes = {
  id: PropTypes.any,
  company: PropTypes.object,
  totals: PropTypes.array,
};
