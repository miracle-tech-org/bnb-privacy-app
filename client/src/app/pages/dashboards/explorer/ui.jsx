// Import Dependencies
import PropTypes from "prop-types";
import clsx from "clsx";

// Local Imports
import { Card, Table, TBody, Th, THead, Tr } from "components/ui";

// ----------------------------------------------------------------------

// The explorer's building blocks, in the template's dashboard styles.

/** Page title row: heading and subtitle on the left, actions on the right. */
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="col-span-12 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h2 className="dark:text-dark-50 truncate text-xl font-medium text-gray-800 lg:text-2xl">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs-plus dark:text-dark-300 mt-0.5 text-gray-400">
            {subtitle}
          </p>
        )}
      </div>
      {actions}
    </div>
  );
}

PageHeader.propTypes = {
  title: PropTypes.node,
  subtitle: PropTypes.node,
  actions: PropTypes.node,
};

/** A card with the template's widget header (title left, actions right). */
export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
}) {
  return (
    <Card className={clsx("px-4 pb-4 sm:px-5", className)}>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <h2 className="dark:text-dark-100 truncate font-medium tracking-wide text-gray-800">
            {title}
          </h2>
          {description && (
            <p className="dark:text-dark-300 mt-0.5 text-xs text-gray-400">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      {children}
    </Card>
  );
}

SectionCard.propTypes = {
  title: PropTypes.node,
  description: PropTypes.node,
  actions: PropTypes.node,
  children: PropTypes.node,
  className: PropTypes.string,
};

/** A figure in the template's CRM analytics stat card. */
export function StatCard({ label, children, hint, Icon, className }) {
  return (
    <Card className={clsx("p-3 lg:p-4", className)}>
      <div className="flex justify-between gap-1">
        <div className="dark:text-dark-100 min-w-0 truncate text-xl font-semibold text-gray-800">
          {children}
        </div>
        {Icon && (
          <Icon className="this:primary text-this dark:text-this-light size-5 shrink-0" />
        )}
      </div>
      <p className="text-xs-plus mt-1">{label}</p>
      {hint && (
        <p className="dark:text-dark-300 mt-0.5 text-xs text-gray-400">
          {hint}
        </p>
      )}
    </Card>
  );
}

StatCard.propTypes = {
  label: PropTypes.node,
  children: PropTypes.node,
  hint: PropTypes.node,
  Icon: PropTypes.elementType,
  className: PropTypes.string,
};

/** The template's table look (gray header row, bordered rows) for rows built by hand. */
export function DataTable({ columns, children, className }) {
  return (
    <div className="min-w-full overflow-x-auto">
      <Table
        hoverable
        className={clsx("w-full text-left rtl:text-right", className)}
      >
        <THead>
          <Tr>
            {columns.map((c, i) => (
              <Th
                key={i}
                className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800 uppercase ltr:first:pl-4 sm:ltr:first:pl-5"
              >
                {c}
              </Th>
            ))}
          </Tr>
        </THead>
        <TBody>{children}</TBody>
      </Table>
    </div>
  );
}

DataTable.propTypes = {
  columns: PropTypes.array,
  children: PropTypes.node,
  className: PropTypes.string,
};

export const rowClass =
  "border-y border-transparent border-b-gray-200 dark:border-b-dark-500";
