// Import Dependencies
import PropTypes from "prop-types";
import { useQuery } from "@tanstack/react-query";
import { useBalance, useReadContract, useReadContracts } from "wagmi";
import { formatEther, zeroAddress, zeroHash } from "viem";
import { PlusIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Button, Select } from "components/ui";
import { DecryptNotice, RevealButton } from "components/web3/RevealButton";
import { useAutoReveal, useDecrypt } from "app/contexts/decrypt/context";
import { PAYROLL, TOKEN } from "configs/contracts.config";
import { api } from "lib/api";
import { formatDate } from "lib/format";
import { AuditorCard } from "./AuditorCard";
import { EmployeesTable } from "./EmployeesTable";
import { PayrollHistory } from "./PayrollHistory";
import { RunPayroll } from "./RunPayroll";
import { SetupChecklist } from "./SetupChecklist";
import { Statistics } from "./Statistics";
import { DashboardSkeleton } from "./index";
import { chainId, payroll, token } from "../shared";

// ----------------------------------------------------------------------

export function CompanyDashboard({
  companyId,
  companyIds,
  onSelect,
  address,
  onNew,
}) {
  const { reveal } = useDecrypt();
  const company = useReadContract({
    ...payroll,
    functionName: "getCompany",
    args: [companyId],
  });
  const staff = useReadContract({
    ...payroll,
    functionName: "getStaff",
    args: [companyId],
  });
  const list = staff.data ?? [];
  const employees = useReadContracts({
    contracts: list.map((e) => ({
      ...payroll,
      functionName: "getEmployee",
      args: [companyId, e],
    })),
  });
  const totals = useReadContract({
    ...payroll,
    functionName: "getTotals",
    args: [companyId],
  });
  const treasury = useReadContract({
    ...token,
    functionName: "balanceOf",
    args: [address],
  });
  const operatorUntil = useReadContract({
    ...token,
    functionName: "operatorUntil",
    args: [address, PAYROLL],
  });
  const gas = useBalance({ address, chainId });
  const labels = useQuery({
    queryKey: ["labels", String(companyId)],
    queryFn: () => api.labels(companyId),
  });
  useAutoReveal(PAYROLL, [
    ...(totals.data ?? []),
    ...(employees.data ?? []).flatMap((e) => [
      e.result?.salary,
      e.result?.lastPayslip,
    ]),
  ]);
  useAutoReveal(TOKEN, [treasury.data]);

  const c = company.data;
  if (!c) return <DashboardSkeleton />;

  const rows = list.map((who, i) => ({
    address: who,
    ...(employees.data?.[i]?.result ?? {}),
    label: labels.data?.find((l) => l.employee === who.toLowerCase()),
  }));
  const [totalSalaries, totalPaid] = totals.data ?? [];
  const authorized = Number(operatorUntil.data ?? 0) > Date.now() / 1000;
  const funded = treasury.data && treasury.data !== zeroHash;
  const hasGas = gas.data && Number(formatEther(gas.data.value)) >= 0.002;

  async function revealAll() {
    const handles = [
      totalSalaries,
      totalPaid,
      ...rows.flatMap((r) => [r.salary, r.lastPayslip]),
    ];
    const ok = await reveal(PAYROLL, handles);
    if (ok) await reveal(TOKEN, [treasury.data]);
  }

  return (
    <div className="transition-content mt-5 grid grid-cols-12 gap-4 px-(--margin-x) pb-8 sm:gap-5 lg:mt-6 lg:gap-6">
      <div className="col-span-12 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2
            className="dark:text-dark-50 truncate text-xl font-medium text-gray-800 lg:text-2xl"
            data-testid="company-name"
          >
            {c.name}
          </h2>
          <p className="text-xs-plus dark:text-dark-300 mt-0.5 text-gray-400">
            Company #{String(companyId)} · created {formatDate(c.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {companyIds.length > 1 && (
            <Select
              aria-label="Company"
              className="h-9 py-1"
              value={String(companyId)}
              onChange={(e) => onSelect(BigInt(e.target.value))}
            >
              {companyIds.map((id) => (
                <CompanyOption key={String(id)} id={id} />
              ))}
            </Select>
          )}
          <Button variant="outlined" className="h-9 gap-2" onClick={onNew}>
            <PlusIcon className="size-4" />
            <span>New company</span>
          </Button>
          <RevealButton
            onReveal={revealAll}
            ready={
              Boolean(totals.data && treasury.data) &&
              rows.every((r) => r.salary)
            }
            loadError={totals.isError || treasury.isError || employees.isError}
            onRetry={() =>
              Promise.all([
                totals.refetch(),
                treasury.refetch(),
                employees.refetch(),
              ])
            }
          />
        </div>
      </div>
      <DecryptNotice />

      <div className="col-span-12">
        <Statistics
          employeeCount={c.employeeCount}
          totalSalaries={totalSalaries}
          totalPaid={totalPaid}
          treasury={treasury.data}
        />
      </div>

      <div className="col-span-12 space-y-4 sm:space-y-5 lg:col-span-8 lg:space-y-6">
        <EmployeesTable companyId={companyId} address={address} rows={rows} />
        <PayrollHistory companyId={companyId} />
      </div>

      <div className="col-span-12 space-y-4 sm:space-y-5 lg:col-span-4 lg:space-y-6">
        <SetupChecklist
          steps={[
            { done: hasGas, title: "Gas for transactions", body: "gas" },
            { done: funded, title: "Fund your treasury", body: "claim" },
            {
              done: authorized,
              title: "Authorize the payroll contract",
              body: "authorize",
            },
            {
              done: rows.length > 0,
              title: "Add employees",
              body: "Use “Add employee” above the employees table.",
            },
            {
              done: c.auditor !== zeroAddress,
              title: "Add an auditor (optional)",
              body: "See the Auditor card below.",
            },
          ]}
        />
        <RunPayroll
          companyId={companyId}
          staffCount={rows.length}
          authorized={authorized}
          lastRunAt={c.lastRunAt}
          runCount={c.runCount}
        />
        <AuditorCard companyId={companyId} current={c.auditor} />
      </div>
    </div>
  );
}

CompanyDashboard.propTypes = {
  companyId: PropTypes.any,
  companyIds: PropTypes.array,
  onSelect: PropTypes.func,
  address: PropTypes.string,
  onNew: PropTypes.func,
};

function CompanyOption({ id }) {
  const c = useReadContract({
    ...payroll,
    functionName: "getCompany",
    args: [id],
  });
  return <option value={String(id)}>{c.data?.name ?? `Company #${id}`}</option>;
}

CompanyOption.propTypes = {
  id: PropTypes.any,
};
