// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { PlayIcon } from "@heroicons/react/24/solid";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Button, Card } from "components/ui";
import { SoftAlert } from "components/web3/SoftAlert";
import { useTx } from "app/contexts/tx/context";
import { PAYROLL_BATCH } from "configs/contracts.config";
import { formatDate } from "lib/format";
import { useWrite } from "lib/wallet";
import { payroll } from "../shared";

// ----------------------------------------------------------------------

export function RunPayroll({
  companyId,
  staffCount,
  authorized,
  lastRunAt,
  runCount,
}) {
  const { run } = useTx();
  const writeContractAsync = useWrite();
  const [progress, setProgress] = useState(null);
  const batches = Math.ceil(staffCount / PAYROLL_BATCH);

  async function runAll() {
    for (let b = 0; b < batches; b++) {
      const from = b * PAYROLL_BATCH;
      const to = Math.min(staffCount, from + PAYROLL_BATCH);
      setProgress(`Batch ${b + 1} of ${batches}`);
      const receipt = await run({
        title:
          batches > 1
            ? `Run payroll (batch ${b + 1}/${batches})`
            : "Run payroll",
        action: "run-payroll",
        send: () =>
          writeContractAsync({
            ...payroll,
            functionName: "runPayroll",
            args: [companyId, BigInt(from), BigInt(to)],
          }),
      });
      if (!receipt) break;
    }
    setProgress(null);
  }

  return (
    <Card className="px-4 pb-4 sm:px-5" data-testid="run-payroll">
      <div className="flex items-center justify-between py-3">
        <h2 className="dark:text-dark-100 font-medium tracking-wide text-gray-800">
          Run Payroll
        </h2>
      </div>
      <p>
        Pays every employee their encrypted salary from your treasury in{" "}
        {batches > 1 ? `${batches} transactions` : "one transaction"}. Nobody
        watching the chain learns any amount. If your treasury runs short, the
        people it can&apos;t cover receive 0 and nothing is revealed.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="dark:bg-dark-800 rounded-lg bg-gray-100 px-3 py-2">
          <p className="dark:text-dark-300 text-xs text-gray-400">
            Runs so far
          </p>
          <p className="dark:text-dark-100 text-base font-medium text-gray-800">
            {String(runCount)}
          </p>
        </div>
        <div className="dark:bg-dark-800 rounded-lg bg-gray-100 px-3 py-2">
          <p className="dark:text-dark-300 text-xs text-gray-400">Last run</p>
          <p className="dark:text-dark-100 truncate text-base font-medium text-gray-800">
            {formatDate(lastRunAt)}
          </p>
        </div>
      </div>
      {!authorized && (
        <SoftAlert
          color="warning"
          Icon={ExclamationTriangleIcon}
          className="text-xs-plus mt-4"
        >
          Authorize the payroll contract first (setup step 3).
        </SoftAlert>
      )}
      <Button
        color="primary"
        className="mt-4 h-10 w-full gap-2"
        onClick={runAll}
        disabled={!staffCount || !!progress || !authorized}
        data-testid="run-payroll-btn"
      >
        <PlayIcon className="size-4" />
        {progress ?? `Pay ${staffCount} employee${staffCount === 1 ? "" : "s"}`}
      </Button>
    </Card>
  );
}

RunPayroll.propTypes = {
  companyId: PropTypes.any,
  staffCount: PropTypes.number,
  authorized: PropTypes.bool,
  lastRunAt: PropTypes.any,
  runCount: PropTypes.any,
};
