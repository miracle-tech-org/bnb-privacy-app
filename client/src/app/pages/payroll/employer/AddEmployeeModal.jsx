// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { useQueryClient } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { isAddress } from "viem";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import {
  BanknotesIcon,
  BriefcaseIcon,
  UserIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";

// Local Imports
import { Button, Input } from "components/ui";
import { FormModal } from "components/shared/FormModal";
import { FormError } from "components/web3/SoftAlert";
import { useTx } from "app/contexts/tx/context";
import { PAYROLL } from "configs/contracts.config";
import { api } from "lib/api";
import { encryptUint64 } from "lib/fhevm";
import { parseAmount, shortAddress } from "lib/format";
import { useWrite } from "lib/wallet";
import { chainId, payroll } from "../shared";

// ----------------------------------------------------------------------

const schema = (owner) =>
  Yup.object().shape({
    who: Yup.string()
      .trim()
      .required("Enter the employee's wallet address")
      .test("address", "Enter a valid wallet address (0x…)", (v) =>
        isAddress(v ?? ""),
      )
      .test(
        "self",
        "You cannot employ yourself",
        (v) => v?.toLowerCase() !== owner?.toLowerCase(),
      ),
    name: Yup.string().max(64),
    role: Yup.string().max(64),
    salary: Yup.string()
      .trim()
      .required("Enter the salary")
      .test("amount", "Enter an amount like 3000 or 2500.50", (v) => {
        try {
          return parseAmount(v ?? "") > 0n;
        } catch {
          return false;
        }
      }),
  });

const empty = { who: "", name: "", role: "", salary: "" };

export function AddEmployeeModal({ isOpen, close, companyId, address }) {
  return (
    <FormModal isOpen={isOpen} close={close} title="Add an employee">
      <AddEmployeeForm close={close} companyId={companyId} address={address} />
    </FormModal>
  );
}

AddEmployeeModal.propTypes = {
  isOpen: PropTypes.bool,
  close: PropTypes.func,
  companyId: PropTypes.any,
  address: PropTypes.string,
};

function AddEmployeeForm({ close, companyId, address }) {
  const { run } = useTx();
  const queryClient = useQueryClient();
  const publicClient = usePublicClient({ chainId });
  const writeContractAsync = useWrite();
  const [error, setError] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: yupResolver(schema(address)), defaultValues: empty });

  async function onSubmit(form) {
    setError(null);
    const who = form.who.trim();
    const value = parseAmount(form.salary);
    const receipt = await run({
      title: `Add ${form.name || shortAddress(who)}`,
      action: "add-employee",
      send: async (step) => {
        step("Encrypting the salary in your browser…");
        const enc = await encryptUint64({
          publicClient,
          value,
          contractAddress: PAYROLL,
          userAddress: address,
        });
        step("Confirm in your wallet…");
        return writeContractAsync({
          ...payroll,
          functionName: "addEmployee",
          args: [companyId, who, enc.handle, enc.inputProof],
        });
      },
    });
    if (!receipt)
      return setError(
        "The employee was not added. See the notification for details.",
      );
    // Name and role are private notes for you, stored off-chain (never the salary)
    if (form.name || form.role) {
      await api
        .saveLabel(companyId, who, { name: form.name, role: form.role })
        .catch(() => {});
      await queryClient.invalidateQueries({
        queryKey: ["labels", String(companyId)],
      });
    }
    reset(empty);
    close();
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      data-testid="add-employee"
      autoComplete="off"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&_.prefix]:pointer-events-none">
        <Input
          label="Wallet address"
          placeholder="Wallet address 0x…"
          className="font-mono"
          prefix={<WalletIcon className="size-4.5" />}
          {...register("who")}
          error={errors.who?.message}
          classNames={{ root: "sm:col-span-2" }}
        />
        <Input
          label="Name"
          placeholder="Name (private note)"
          maxLength={64}
          prefix={<UserIcon className="size-4.5" />}
          {...register("name")}
          error={errors.name?.message}
        />
        <Input
          label="Role"
          placeholder="Role (private note)"
          maxLength={64}
          prefix={<BriefcaseIcon className="size-4.5" />}
          {...register("role")}
          error={errors.role?.message}
        />
        <Input
          label="Salary per period"
          placeholder="Salary per period (cUSD)"
          inputMode="decimal"
          prefix={<BanknotesIcon className="size-4.5" />}
          {...register("salary")}
          error={errors.salary?.message}
          classNames={{ root: "sm:col-span-2" }}
        />
      </div>
      <p className="dark:text-dark-300 mt-3 text-xs text-gray-400">
        The salary is encrypted in your browser before it leaves this page. Only
        you and this employee can ever decrypt it. Name and role are private
        notes kept by the app server.
      </p>
      <FormError>{error}</FormError>
      <div className="mt-5 flex justify-end gap-3">
        <Button className="min-w-[7rem]" onClick={close}>
          Cancel
        </Button>
        <Button
          type="submit"
          color="primary"
          className="min-w-[7rem]"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Working…" : "Add with encrypted salary"}
        </Button>
      </div>
    </form>
  );
}

AddEmployeeForm.propTypes = AddEmployeeModal.propTypes;
