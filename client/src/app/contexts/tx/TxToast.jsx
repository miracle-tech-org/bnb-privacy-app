// Import Dependencies
import clsx from "clsx";
import { toast } from "sonner";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
} from "@heroicons/react/20/solid";

// Local Imports
import { Spinner } from "components/ui";
import { explorerTxUrl } from "configs/chains.config";
import { shortAddress } from "lib/format";

// ----------------------------------------------------------------------

const tone = {
  pending: "border-gray-200 dark:border-dark-500",
  success: "border-success/40 dark:border-success-light/40",
  error: "border-error/40 dark:border-error-light/40",
};

/** One transaction's progress, rendered inside the template's sonner Toaster. */
export function TxToast({ id, title, status, text, hash }) {
  const url = hash && explorerTxUrl(hash);
  return (
    <div
      data-testid="toast"
      className={clsx(
        `toast-${status}`,
        "shadow-soft dark:bg-dark-700 flex w-[356px] max-w-full gap-3 rounded-lg border bg-white p-4 text-sm dark:shadow-none",
        tone[status],
      )}
    >
      <div className="mt-0.5 shrink-0">
        {status === "pending" && (
          <Spinner color="primary" className="size-4 border-2" />
        )}
        {status === "success" && (
          <CheckCircleIcon className="text-success dark:text-success-light size-5" />
        )}
        {status === "error" && (
          <ExclamationTriangleIcon className="text-error dark:text-error-light size-5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="dark:text-dark-50 font-medium text-gray-800">{title}</p>
        <p className="dark:text-dark-200 mt-0.5 break-words text-gray-600">
          {text}
        </p>
        {hash &&
          (url ? (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="text-primary-600 dark:text-primary-400 mt-1 inline-block text-xs hover:underline"
            >
              View transaction {shortAddress(hash)}
            </a>
          ) : (
            <code className="dark:text-dark-300 mt-1 inline-block text-xs text-gray-500">
              {shortAddress(hash)}
            </code>
          ))}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => toast.dismiss(id)}
        className="dark:hover:bg-dark-500 -m-1 size-6 shrink-0 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
      >
        <XMarkIcon className="size-4" />
      </button>
    </div>
  );
}
