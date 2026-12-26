// Import Dependencies
import PropTypes from "prop-types";
import { CheckIcon, LockClosedIcon } from "@heroicons/react/20/solid";

// Local Imports
import { Badge, Card, Table, TBody, Td, Th, THead, Tr } from "components/ui";

// ----------------------------------------------------------------------

// Who can decrypt what. Enforced by Zama's access control list on-chain, not by this website.
const MATRIX = [
  ["Each salary", "yes", "own only", "no", "no"],
  ["Each payslip", "yes", "own only", "no", "no"],
  ["Payroll total", "yes", "no", "yes", "no"],
  ["Token balance", "own only", "own only", "own only", "no"],
  ["Who is employed, run dates", "yes", "yes", "yes", "yes"],
];

const COLUMNS = ["Employer", "Employee", "Auditor", "Public"];

function Cell({ value }) {
  if (value === "yes")
    return (
      <CheckIcon
        className="text-success dark:text-success-light size-5"
        aria-label="yes"
      />
    );
  if (value === "no")
    return (
      <LockClosedIcon
        className="dark:text-dark-400 size-4 text-gray-300"
        aria-label="no"
      />
    );
  return (
    <Badge
      variant="soft"
      color="primary"
      className="rounded-full whitespace-nowrap"
    >
      own only
    </Badge>
  );
}

Cell.propTypes = {
  value: PropTypes.string,
};

export function PrivacyMatrix() {
  return (
    <div>
      <div className="table-toolbar flex items-center justify-between">
        <h2 className="dark:text-dark-100 truncate text-base font-medium tracking-wide text-gray-800">
          Who Can See What
        </h2>
        <span className="dark:text-dark-300 text-xs text-gray-400 max-sm:hidden">
          Enforced on-chain by Zama&apos;s access control list
        </span>
      </div>
      <Card className="mt-3">
        <div className="min-w-full overflow-x-auto">
          <Table hoverable className="matrix w-full text-left rtl:text-right">
            <THead>
              <Tr>
                <Th className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800 uppercase ltr:rounded-tl-lg rtl:rounded-tr-lg">
                  Data
                </Th>
                {COLUMNS.map((c) => (
                  <Th
                    key={c}
                    className="dark:bg-dark-800 dark:text-dark-100 bg-gray-200 font-semibold text-gray-800 uppercase last:ltr:rounded-tr-lg last:rtl:rounded-tl-lg"
                  >
                    {c}
                  </Th>
                ))}
              </Tr>
            </THead>
            <TBody>
              {MATRIX.map(([what, ...cells]) => (
                <Tr
                  key={what}
                  className="dark:border-b-dark-500 border-y border-transparent border-b-gray-200"
                >
                  <Td className="dark:text-dark-100 font-medium text-gray-800">
                    {what}
                  </Td>
                  {cells.map((c, i) => (
                    <Td key={i}>
                      <Cell value={c} />
                    </Td>
                  ))}
                </Tr>
              ))}
            </TBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
