// Import Dependencies
import PropTypes from "prop-types";
import clsx from "clsx";

// ----------------------------------------------------------------------

// The template's soft alert (components/alert "Soft" variant). color: info | success | warning | error | primary.
// The error color also carries the .error class the e2e checks look for.
export function SoftAlert({
  color = "info",
  Icon,
  className,
  children,
  ...rest
}) {
  return (
    <div
      className={clsx(
        `this:${color}`,
        "bg-this-darker/10 text-this-darker dark:bg-this-lighter/10 dark:text-this-lighter flex rounded-lg px-4 py-4 sm:px-5",
        color === "error" && "error",
        className,
      )}
      {...rest}
    >
      {Icon && <Icon className="size-5 shrink-0 ltr:mr-3 rtl:ml-3" />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

SoftAlert.propTypes = {
  color: PropTypes.string,
  Icon: PropTypes.elementType,
  className: PropTypes.string,
  children: PropTypes.node,
};

/** An error line under a form, in the template's input error style. */
export function FormError({ children, className }) {
  if (!children) return null;
  return (
    <p
      className={clsx(
        "error input-text-error text-error dark:text-error-lighter mt-2 text-xs",
        className,
      )}
    >
      {children}
    </p>
  );
}

FormError.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
};
