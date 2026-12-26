// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { BuildingOffice2Icon } from "@heroicons/react/24/outline";

// Local Imports
import { Button, Card, Input } from "components/ui";
import { useTx } from "app/contexts/tx/context";
import { useWrite } from "lib/wallet";
import { payroll } from "../shared";

// ----------------------------------------------------------------------

export function CreateCompany({ onCreated, onCancel }) {
  const { run } = useTx();
  const writeContractAsync = useWrite();
  const [name, setName] = useState("");

  async function submit(e) {
    e.preventDefault();
    const receipt = await run({
      title: `Create ${name}`,
      action: "create-company",
      send: () =>
        writeContractAsync({
          ...payroll,
          functionName: "createCompany",
          args: [name.trim()],
        }),
    });
    if (receipt) onCreated();
  }

  return (
    <main className="grid w-full grow grid-cols-1 place-items-center py-10 lg:py-16">
      <div className="w-full max-w-[30rem] p-4 sm:px-5">
        <div className="text-center">
          <div className="this:primary bg-this shadow-this/50 dark:bg-this-light dark:shadow-this-light/50 mx-auto flex size-16 items-center justify-center rounded-xl shadow-xl">
            <BuildingOffice2Icon className="size-8 text-white" />
          </div>
          <div className="mt-5">
            <h2 className="dark:text-dark-100 text-2xl font-semibold text-gray-600">
              Create your company
            </h2>
            <p className="dark:text-dark-300 text-gray-400">
              Then add employees and run a private payroll
            </p>
          </div>
        </div>
        <Card
          className="mt-5 rounded-lg p-5 lg:p-7"
          data-testid="create-company"
        >
          <form onSubmit={submit} autoComplete="off">
            <Input
              label="Company name"
              placeholder="Company name"
              value={name}
              maxLength={64}
              onChange={(e) => setName(e.target.value)}
              prefix={
                <BuildingOffice2Icon className="size-5" strokeWidth="1" />
              }
              required
            />
            <p className="dark:text-dark-300 mt-2 text-xs text-gray-400">
              The company name and your wallet address are public. Salaries,
              payslips and totals are encrypted.
            </p>
            <Button
              type="submit"
              color="primary"
              className="mt-5 w-full"
              disabled={!name.trim()}
            >
              Create company
            </Button>
            {onCancel && (
              <Button
                variant="outlined"
                className="mt-3 w-full"
                onClick={onCancel}
              >
                Cancel
              </Button>
            )}
          </form>
        </Card>
      </div>
    </main>
  );
}

CreateCompany.propTypes = {
  onCreated: PropTypes.func,
  onCancel: PropTypes.func,
};
