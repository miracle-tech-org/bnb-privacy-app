import {
  CubeTransparentIcon,
  HomeIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";
import DashboardsIcon from "assets/dualicons/dashboards.svg?react";
import { NAV_TYPE_ROOT, NAV_TYPE_ITEM } from "constants/app.constant";

const ROOT_DASHBOARDS = "/dashboards";

const path = (root, item) => `${root}${item}`;

export const dashboards = {
  id: "dashboards",
  type: NAV_TYPE_ROOT,
  path: "/dashboards",
  title: "Dashboards",
  transKey: "nav.dashboards.dashboards",
  Icon: DashboardsIcon,
  childs: [
    {
      id: "dashboards.home",
      path: path(ROOT_DASHBOARDS, "/home"),
      type: NAV_TYPE_ITEM,
      title: "Home",
      transKey: "nav.dashboards.home",
      Icon: HomeIcon,
    },
    {
      id: "dashboards.wallet",
      path: path(ROOT_DASHBOARDS, "/wallet"),
      type: NAV_TYPE_ITEM,
      title: "Wallet",
      transKey: "nav.dashboards.wallet",
      Icon: WalletIcon,
    },
    {
      id: "dashboards.explorer",
      path: path(ROOT_DASHBOARDS, "/explorer"),
      type: NAV_TYPE_ITEM,
      title: "Explorer",
      transKey: "nav.dashboards.explorer",
      Icon: CubeTransparentIcon,
    },
  ],
};
