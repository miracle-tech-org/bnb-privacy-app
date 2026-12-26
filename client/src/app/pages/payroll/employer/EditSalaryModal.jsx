// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { useAccount, usePublicClient } from "wagmi";
import { BanknotesIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Avatar, Button, Input } from "components/ui";
import { FormModal } from "components/shared/FormModal";
import { Secret } from "components/web3/Secret";
import { useTx } from "app/contexts/tx/context";
import { PAYROLL } from "configs/contracts.config";
import { encryptUint64 } from "lib/fhevm";
import { parseAmount, shortAddress } from "lib/format";
import { useWrite } from "lib/wallet";
import { chainId, payroll } from "../shared";

// ----------------------------------------------------------------------

export function EditSalaryModal({ isOpen, close, companyId, employee }) {
  const { run } = useTx();
  const { address } = useAccount();
  const publicClient = usePublicClient({ chainId });
  const writeContractAsync = useWrite();
  const [salary, setSalary] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const name = employee.label?.name || "Unnamed";

  async function submit(e) {
    e.preventDefault();
    let value;
    try {
      value = parseAmount(salary);
    } catch (err) {
      return setError(err.message);
    }
    if (value <= 0n) return setError("Enter an amount above 0.");
    setError(null);
    setBusy(true);
    const receipt = await run({
      title: "Update salary",
      action: "update-salary",
      send: async (step) => {
        step("Encrypting the new salary in your browser…");
        const enc = await encryptUint64({
          publicClient,
          value,
          contractAddress: PAYROLL,
          userAddress: address,
        });
        step("Confirm in your wallet…");
        return writeContractAsync({
          ...payroll,
          functionName: "updateSalary",
          args: [companyId, employee.address, enc.handle, enc.inputProof],
        });
      },
    });
    setBusy(false);
    if (receipt) {
      setSalary("");
      close();
    }
  }

  return (
    <FormModal isOpen={isOpen} close={close} title="Edit salary">
      <form onSubmit={submit} autoComplete="off">
        <div className="dark:bg-dark-800 flex items-center gap-3 rounded-lg bg-gray-100 p-3">
          <Avatar size={10} name={name} initialColor="auto" />
          <div className="min-w-0 flex-1">
            <p className="dark:text-dark-100 font-medium text-gray-800">
              {name}
            </p>
            <p className="dark:text-dark-300 font-mono text-xs text-gray-400">
              {shortAddress(employee.address)}
            </p>
          </div>
          <div className="text-end">
            <p className="dark:text-dark-300 text-xs text-gray-400">Current</p>
            <Secret handle={employee.salary} className="font-medium" />
          </div>
        </div>
        <Input
          label="New salary per period"
          placeholder="New salary (cUSD)"
          inputMode="decimal"
          value={salary}
          onChange={(e) => setSalary(e.target.value.trim())}
          prefix={<BanknotesIcon className="size-4.5" />}
          error={error}
          classNames={{ root: "mt-4" }}
        />
        <p className="dark:text-dark-300 mt-2 text-xs text-gray-400">
          Encrypted in your browser. Applies from the next payroll run.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <Button className="min-w-[7rem]" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            color="primary"
            className="min-w-[7rem]"
            disabled={busy || !salary}
          >
            {busy ? "Working…" : "Save encrypted salary"}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}

EditSalaryModal.propTypes = {
  isOpen: PropTypes.bool,
  close: PropTypes.func,
  companyId: PropTypes.any,
  employee: PropTypes.object,
};
