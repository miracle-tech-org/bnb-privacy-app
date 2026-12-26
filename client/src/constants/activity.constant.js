import {
  ArrowsRightLeftIcon,
  BanknotesIcon,
  BuildingOffice2Icon,
  GiftIcon,
  KeyIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
  UserMinusIcon,
  UserPlusIcon,
} from "@heroicons/react/24/outline";

// What each logged transaction means. Amounts are never logged: only the kind of action and its hash.
export const activityTypes = {
  payroll: { title: "Payroll", color: "primary" },
  token: { title: "Token", color: "info" },
  access: { title: "Access", color: "secondary" },
};

export const activityActions = {
  claim: {
    title: "Test cUSD claimed",
    description: "Faucet claim, amount encrypted",
    type: "token",
    Icon: GiftIcon,
  },
  transfer: {
    title: "Private transfer",
    description: "Confidential cUSD sent",
    type: "token",
    Icon: ArrowsRightLeftIcon,
  },
  "create-company": {
    title: "Company created",
    description: "Name and owner are public",
    type: "payroll",
    Icon: BuildingOffice2Icon,
  },
  "add-employee": {
    title: "Employee added",
    description: "Salary encrypted in the browser",
    type: "payroll",
    Icon: UserPlusIcon,
  },
  "update-salary": {
    title: "Salary updated",
    description: "New salary encrypted",
    type: "payroll",
    Icon: PencilSquareIcon,
  },
  "remove-employee": {
    title: "Employee removed",
    description: "Left the payroll",
    type: "payroll",
    Icon: UserMinusIcon,
  },
  "run-payroll": {
    title: "Payroll run",
    description: "Encrypted payslips sent",
    type: "payroll",
    Icon: BanknotesIcon,
  },
  "set-auditor": {
    title: "Auditor changed",
    description: "Totals shared with the auditor",
    type: "access",
    Icon: ShieldCheckIcon,
  },
  "authorize-payroll": {
    title: "Payroll authorized",
    description: "Contract may pay from the treasury",
    type: "access",
    Icon: KeyIcon,
  },
};

export const getActivity = (action) =>
  activityActions[action] ?? {
    title: action,
    description: "Transaction",
    type: "token",
    Icon: ArrowsRightLeftIcon,
  };
