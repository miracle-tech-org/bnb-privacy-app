// Import Dependencies
import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import PropTypes from "prop-types";
import clsx from "clsx";
import { Fragment } from "react";

// Local Imports
import { Button } from "components/ui";

// ----------------------------------------------------------------------

/** A centered modal with the template's gray header bar and close button (apps/todo modals). */
export function FormModal({ isOpen, close, title, children, className }) {
  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-100 flex flex-col items-center justify-center overflow-hidden px-4 py-6 sm:px-5"
        onClose={close}
      >
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity dark:bg-black/40" />
        </TransitionChild>

        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0 scale-95"
          enterTo="opacity-100 scale-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100 scale-100"
          leaveTo="opacity-0 scale-95"
        >
          <DialogPanel
            className={clsx(
              "scrollbar-sm dark:bg-dark-700 relative flex w-full max-w-lg flex-col overflow-y-auto rounded-lg bg-white transition-all duration-300",
              className,
            )}
          >
            <div className="dark:bg-dark-800 flex items-center justify-between rounded-t-lg bg-gray-200 px-4 py-3 sm:px-5">
              <DialogTitle
                as="h3"
                className="dark:text-dark-100 text-base font-medium text-gray-800"
              >
                {title}
              </DialogTitle>
              <Button
                onClick={close}
                variant="flat"
                isIcon
                aria-label="Close"
                className="size-7 rounded-full ltr:-mr-1.5 rtl:-ml-1.5"
              >
                <XMarkIcon className="size-4.5" />
              </Button>
            </div>
            <div className="px-4 py-4 sm:px-5">{children}</div>
          </DialogPanel>
        </TransitionChild>
      </Dialog>
    </Transition>
  );
}

FormModal.propTypes = {
  isOpen: PropTypes.bool,
  close: PropTypes.func,
  title: PropTypes.node,
  children: PropTypes.node,
  className: PropTypes.string,
};
