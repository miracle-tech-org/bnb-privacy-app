import {
  BanknotesIcon,
  BuildingOffice2Icon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import PeopleIcon from "assets/nav-icons/people.svg?react";
import { NAV_TYPE_ROOT, NAV_TYPE_ITEM } from "constants/app.constant";

const ROOT_PAYROLL = "/payroll";

const path = (root, item) => `${root}${item}`;

export const payroll = {
  id: "payroll",
  type: NAV_TYPE_ROOT,
  path: "/payroll",
  title: "Payroll",
  transKey: "nav.payroll.payroll",
  Icon: PeopleIcon,
  childs: [
    {
      id: "payroll.employer",
      path: path(ROOT_PAYROLL, "/employer"),
      type: NAV_TYPE_ITEM,
      title: "Employer",
      transKey: "nav.payroll.employer",
      Icon: BuildingOffice2Icon,
    },
    {
      id: "payroll.employee",
      path: path(ROOT_PAYROLL, "/my-pay"),
      type: NAV_TYPE_ITEM,
      title: "My pay",
      transKey: "nav.payroll.employee",
      Icon: BanknotesIcon,
    },
    {
      id: "payroll.auditor",
      path: path(ROOT_PAYROLL, "/audit"),
      type: NAV_TYPE_ITEM,
      title: "Audit",
      transKey: "nav.payroll.auditor",
      Icon: ShieldCheckIcon,
    },
  ],
};
