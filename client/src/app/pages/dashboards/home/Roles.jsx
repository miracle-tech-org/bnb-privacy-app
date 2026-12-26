// Import Dependencies
import { Link } from "react-router";
import { ArrowRightIcon } from "@heroicons/react/24/outline";

// Local Imports
import EmployerIcon from "assets/icons/employer.svg?react";
import EmployeeIcon from "assets/icons/employee.svg?react";
import AuditorIcon from "assets/icons/auditor.svg?react";
import { Card } from "components/ui";

// ----------------------------------------------------------------------

const roles = [
  {
    to: "/payroll/employer",
    title: "Employer",
    text: "Create a company, add people with encrypted salaries, and pay everyone in one click.",
    cta: "Run payroll",
    Icon: EmployerIcon,
    color: "primary",
  },
  {
    to: "/payroll/my-pay",
    title: "Employee",
    text: "See your own salary and payslips. Nobody else on the team can.",
    cta: "See my pay",
    Icon: EmployeeIcon,
    color: "success",
  },
  {
    to: "/payroll/audit",
    title: "Auditor",
    text: "Verify payroll totals without seeing what any single person earns.",
    cta: "Audit totals",
    Icon: AuditorIcon,
    color: "info",
  },
];

export function Roles() {
  return roles.map(({ to, title, text, cta, Icon, color }) => (
    <Card
      key={to}
      className="col-span-12 flex flex-col p-4 sm:col-span-4 sm:p-5"
    >
      <div
        className={`this:${color} bg-this/10 dark:bg-this-light/15 flex size-20 items-center justify-center rounded-2xl`}
      >
        <Icon className="size-13" aria-hidden="true" />
      </div>
      <h3 className="dark:text-dark-100 mt-5 text-base font-medium text-gray-800">
        {title}
      </h3>
      <p className="mt-1 flex-1">{text}</p>
      <Link
        to={to}
        className="group text-xs-plus text-primary-600 hover:text-primary-600/70 focus:text-primary-600/70 dark:text-primary-400 dark:hover:text-primary-400/70 mt-4 inline-flex w-fit items-center gap-1 border-b border-dotted border-current pb-0.5 font-medium outline-hidden transition-colors duration-300"
      >
        {cta}
        <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </Card>
  ));
}
