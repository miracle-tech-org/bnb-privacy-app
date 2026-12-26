// Import Dependencies
import { DocumentDuplicateIcon } from "@heroicons/react/20/solid";
import PropTypes from "prop-types";
import clsx from "clsx";
import { toast } from "sonner";

// Local Imports
import { Button, CopyButton } from "components/ui";
import { shortAddress } from "lib/format";

// ----------------------------------------------------------------------

// An address with a copy button, as in the template's crypto balance card. Inherits the text color.
export function CopyAddress({ value, full = false, className }) {
  if (!value) return null;
  return (
    <div className={clsx("flex min-w-0 items-center gap-1", className)}>
      <p className="truncate font-mono" title={value}>
        {full ? value : shortAddress(value)}
      </p>
      <CopyButton value={value}>
        {({ copy }) => (
          <Button
            unstyled
            onClick={() => {
              copy();
              toast.success("Address copied");
            }}
            aria-label="Copy address"
            className="size-5 shrink-0 rounded-full hover:bg-gray-300/20 focus:bg-gray-300/20 active:bg-gray-300/25"
          >
            <DocumentDuplicateIcon className="size-3.5" />
          </Button>
        )}
      </CopyButton>
    </div>
  );
}

CopyAddress.propTypes = {
  value: PropTypes.string,
  full: PropTypes.bool,
  className: PropTypes.string,
};
