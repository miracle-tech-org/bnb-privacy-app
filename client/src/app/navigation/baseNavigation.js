import { NAV_TYPE_ITEM } from "constants/app.constant";
import DashboardsIcon from "assets/dualicons/dashboards.svg?react";
import PeopleIcon from "assets/nav-icons/people.svg?react";

export const baseNavigation = [
  {
    id: "dashboards",
    type: NAV_TYPE_ITEM,
    path: "/dashboards",
    title: "Dashboards",
    transKey: "nav.dashboards.dashboards",
    Icon: DashboardsIcon,
  },
  {
    id: "payroll",
    type: NAV_TYPE_ITEM,
    path: "/payroll",
    title: "Payroll",
    transKey: "nav.payroll.payroll",
    Icon: PeopleIcon,
  },
];
