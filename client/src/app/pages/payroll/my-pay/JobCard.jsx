// Import Dependencies
import PropTypes from "prop-types";
import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { zeroHash } from "viem";
import { BanknotesIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Avatar, Badge, Card } from "components/ui";
import { CopyAddress } from "components/web3/CopyAddress";
import { Secret } from "components/web3/Secret";
import { TxHash } from "components/web3/TxHash";
import { FROM_BLOCK } from "configs/contracts.config";
import { getContractEventsChunked } from "lib/logs";
import { api } from "lib/api";
import { formatDate } from "lib/format";
import { payroll } from "../shared";

// ----------------------------------------------------------------------

function Field({ label, hint, children }) {
  return (
    <div className="dark:bg-dark-800 rounded-lg bg-gray-100 px-3 py-2.5">
      <p className="dark:text-dark-300 text-xs text-gray-400">{label}</p>
      <div className="dark:text-dark-100 mt-1 text-lg font-semibold text-gray-800">
        {children}
      </div>
      {hint && (
        <p className="dark:text-dark-300 text-xs text-gray-400">{hint}</p>
      )}
    </div>
  );
}

Field.propTypes = {
  label: PropTypes.string,
  hint: PropTypes.node,
  children: PropTypes.node,
};

// One employer: the encrypted salary and payslip, and the payments received (public: dates and runs only).
export function JobCard({ id, company, job, address }) {
  const publicClient = usePublicClient({ chainId: payroll.chainId });
  const payments = useQuery({
    queryKey: ["payments", String(id), address],
    queryFn: async () => {
      // The API's event index first; reading the chain directly is the fallback.
      try {
        return await api.listPayments(String(id), address);
      } catch {
        /* API offline: read the logs below */
      }
      const logs = await getContractEventsChunked(
        publicClient,
        {
          ...payroll,
          eventName: "EmployeePaid",
          args: { companyId: id, employee: address },
        },
        FROM_BLOCK,
      );
      const blocks = await Promise.all(
        logs.map((l) => publicClient.getBlock({ blockNumber: l.blockNumber })),
      );
      return logs
        .map((l, i) => ({
          runId: l.args.runId,
          hash: l.transactionHash,
          time: blocks[i].timestamp,
        }))
        .reverse();
    },
  });
  if (!company || !job) return null;

  return (
    <Card className="px-4 pb-4 sm:px-5" data-testid="job">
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
            <p className="dark:text-dark-300 text-xs text-gray-400">
              Company #{String(id)}
            </p>
          </div>
        </div>
        <Badge
          variant="soft"
          color={job.active ? "success" : "neutral"}
          className="rounded-full"
        >
          {job.active ? "Employed" : "Left"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Salary per period">
          <Secret handle={job.salary} testId="my-salary" />
        </Field>
        <Field label="Last payslip" hint={formatDate(job.lastPaidAt)}>
          <Secret
            handle={job.lastPayslip !== zeroHash ? job.lastPayslip : null}
            testId="my-payslip"
          />
        </Field>
        <Field label="Employer">
          <CopyAddress value={company.owner} className="text-sm font-normal" />
        </Field>
      </div>

      <div className="mt-5 flex h-8 items-center justify-between">
        <h3 className="dark:text-dark-100 font-medium tracking-wide text-gray-800">
          Recent Payments
        </h3>
        <span className="dark:text-dark-300 text-xs text-gray-400">
          {payments.data?.length ?? 0} total
        </span>
      </div>
      {!payments.data?.length ? (
        <p className="text-xs-plus dark:text-dark-300 mt-2 text-gray-400">
          No payments yet.
        </p>
      ) : (
        <div className="mt-2 space-y-3.5">
          {payments.data.slice(0, 6).map((p) => (
            <div
              key={p.hash}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <Avatar
                  size={10}
                  initialColor="success"
                  classNames={{ display: "rounded-full" }}
                >
                  <BanknotesIcon className="size-5" />
                </Avatar>
                <div className="flex flex-col">
                  <span className="dark:text-dark-100 text-sm font-medium text-gray-800">
                    Payroll run #{String(p.runId)}
                  </span>
                  <span className="dark:text-dark-300 text-xs text-gray-400">
                    {formatDate(p.time)}
                  </span>
                </div>
              </div>
              <TxHash hash={p.hash} />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

JobCard.propTypes = {
  id: PropTypes.any,
  company: PropTypes.object,
  job: PropTypes.object,
  address: PropTypes.string,
};
