// Import Dependencies
import { Link } from "react-router";
import PropTypes from "prop-types";
import clsx from "clsx";
import { CheckIcon } from "@heroicons/react/20/solid";

// Local Imports
import { Badge, Button, Card, Progress } from "components/ui";
import { useTx } from "app/contexts/tx/context";
import { PAYROLL } from "configs/contracts.config";
import { useWrite } from "lib/wallet";
import { token } from "../shared";

// ----------------------------------------------------------------------

const ONE_YEAR = 365 * 24 * 60 * 60;

export function SetupChecklist({ steps }) {
  const done = steps.filter((s) => s.done).length;
  const complete = done === steps.length;

  return (
    <Card className="px-4 pb-4 sm:px-5" data-testid="setup">
      <div className="flex items-center justify-between py-3">
        <h2 className="dark:text-dark-100 font-medium tracking-wide text-gray-800">
          Setup
        </h2>
        <Badge
          color={complete ? "success" : "primary"}
          variant="soft"
          className="rounded-full"
        >
          {done}/{steps.length}
        </Badge>
      </div>
      <Progress
        value={(done / steps.length) * 100}
        color={complete ? "success" : "primary"}
        className="h-1.5"
      />
      <ol className="mt-4 space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <div
              className={clsx(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                s.done
                  ? "bg-success text-white"
                  : "bg-gray-150 dark:bg-dark-500 dark:text-dark-100 text-gray-600",
              )}
            >
              {s.done ? <CheckIcon className="size-4" /> : i + 1}
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={clsx(
                  "font-medium",
                  s.done
                    ? "dark:text-dark-300 text-gray-400 line-through"
                    : "dark:text-dark-100 text-gray-800",
                )}
              >
                {s.title}
              </p>
              {!s.done && (
                <div className="text-xs-plus mt-1">
                  <StepBody body={s.body} />
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

SetupChecklist.propTypes = {
  steps: PropTypes.array,
};

function StepBody({ body }) {
  if (body === "gas")
    return (
      <Link
        to="/dashboards/wallet"
        className="text-primary-600 dark:text-primary-400 hover:underline"
      >
        Get free gas on the Wallet page
      </Link>
    );
  if (body === "claim") return <ClaimTokens />;
  if (body === "authorize") return <Authorize />;
  return <p>{body}</p>;
}

StepBody.propTypes = {
  body: PropTypes.string,
};

function ClaimTokens() {
  const { run } = useTx();
  const writeContractAsync = useWrite();
  return (
    <Button
      variant="soft"
      color="primary"
      className="text-xs-plus h-8 px-3"
      onClick={() =>
        run({
          title: "Get 10,000 test cUSD",
          action: "claim",
          send: () => writeContractAsync({ ...token, functionName: "claim" }),
        })
      }
    >
      Get 10,000 test cUSD
    </Button>
  );
}

function Authorize() {
  const { run } = useTx();
  const writeContractAsync = useWrite();
  return (
    <>
      <p className="mb-2">
        Lets the payroll contract pay your staff from your cUSD balance, for one
        year. You can revoke it any time.
      </p>
      <Button
        variant="soft"
        color="primary"
        className="text-xs-plus h-8 px-3"
        onClick={() =>
          run({
            title: "Authorize payroll contract",
            action: "authorize-payroll",
            send: () =>
              writeContractAsync({
                ...token,
                functionName: "setOperator",
                args: [PAYROLL, Math.floor(Date.now() / 1000) + ONE_YEAR],
              }),
          })
        }
      >
        Authorize payroll
      </Button>
    </>
  );
}
