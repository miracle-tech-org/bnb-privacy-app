// Import Dependencies
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Transition,
} from "@headlessui/react";
import { EllipsisHorizontalIcon } from "@heroicons/react/20/solid";
import {
  ExclamationTriangleIcon,
  PencilSquareIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import PropTypes from "prop-types";
import { Fragment, useState } from "react";

// Local Imports
import { ConfirmModal } from "components/shared/ConfirmModal";
import { Button } from "components/ui";
import { useTx } from "app/contexts/tx/context";
import { useDisclosure } from "hooks";
import { shortAddress } from "lib/format";
import { useWrite } from "lib/wallet";
import { EditSalaryModal } from "./EditSalaryModal";
import { payroll } from "../shared";

// ----------------------------------------------------------------------

const itemClass = (focus) =>
  clsx(
    "flex h-9 w-full items-center space-x-3 px-3 tracking-wide outline-hidden transition-colors",
    focus && "bg-gray-100 text-gray-800 dark:bg-dark-600 dark:text-dark-100",
  );

// The template's row actions menu: edit the encrypted salary, or remove the employee (with a confirm).
export function RowActions({ row, table }) {
  const employee = row.original;
  const companyId = table.options.meta?.companyId;
  const { run } = useTx();
  const writeContractAsync = useWrite();
  const [editOpen, edit] = useDisclosure(false);
  const [confirmOpen, confirm] = useDisclosure(false);
  const [state, setState] = useState("pending");
  const [loading, setLoading] = useState(false);
  const who = employee.label?.name || shortAddress(employee.address);

  const messages = {
    pending: {
      Icon: ExclamationTriangleIcon,
      title: `Remove ${who}?`,
      description:
        "They leave the payroll and receive no further payslips. Their past payslips stay theirs.",
      actionText: "Remove",
    },
    success: { title: `${who} removed` },
    error: {
      description:
        "The transaction did not go through. Check the notification and try again.",
    },
  };

  async function remove() {
    setLoading(true);
    const receipt = await run({
      title: "Remove employee",
      action: "remove-employee",
      send: () =>
        writeContractAsync({
          ...payroll,
          functionName: "removeEmployee",
          args: [companyId, employee.address],
        }),
    });
    setLoading(false);
    setState(receipt ? "success" : "error");
  }

  return (
    <>
      <div className="flex justify-end">
        <Menu as="div" className="relative inline-block text-left">
          <MenuButton
            as={Button}
            variant="flat"
            isIcon
            aria-label="Employee actions"
            className="size-8 rounded-full"
          >
            <EllipsisHorizontalIcon className="size-4.5" />
          </MenuButton>
          <Transition
            as={Fragment}
            enter="transition ease-out"
            enterFrom="opacity-0 translate-y-2"
            enterTo="opacity-100 translate-y-0"
            leave="transition ease-in"
            leaveFrom="opacity-100 translate-y-0"
            leaveTo="opacity-0 translate-y-2"
          >
            <MenuItems
              anchor={{ to: "bottom end", gap: 12 }}
              className="dark:border-dark-500 dark:bg-dark-750 absolute z-100 w-[10rem] rounded-lg border border-gray-300 bg-white py-1 shadow-lg shadow-gray-200/50 outline-hidden focus-visible:outline-hidden dark:shadow-none"
            >
              <MenuItem>
                {({ focus }) => (
                  <button className={itemClass(focus)} onClick={edit.open}>
                    <PencilSquareIcon className="size-4.5 stroke-1" />
                    <span>Edit salary</span>
                  </button>
                )}
              </MenuItem>
              <MenuItem>
                {({ focus }) => (
                  <button
                    className={clsx(
                      itemClass(focus),
                      "this:error text-this dark:text-this-light",
                      focus && "bg-this/10 dark:bg-this-light/10",
                    )}
                    onClick={() => {
                      setState("pending");
                      confirm.open();
                    }}
                  >
                    <TrashIcon className="size-4.5 stroke-1" />
                    <span>Remove</span>
                  </button>
                )}
              </MenuItem>
            </MenuItems>
          </Transition>
        </Menu>
      </div>

      <EditSalaryModal
        isOpen={editOpen}
        close={edit.close}
        companyId={companyId}
        employee={employee}
      />
      <ConfirmModal
        show={confirmOpen}
        onClose={confirm.close}
        messages={messages}
        onOk={remove}
        confirmLoading={loading}
        state={state}
      />
    </>
  );
}

RowActions.propTypes = {
  row: PropTypes.object,
  table: PropTypes.object,
};
