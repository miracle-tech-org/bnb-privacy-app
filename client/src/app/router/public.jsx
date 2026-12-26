// Import Dependencies
import { Navigate } from "react-router";

// Local Imports
import { DynamicLayout } from "app/layouts/DynamicLayout";

// ----------------------------------------------------------------------

// Pages anyone can open, wallet or not
const publicRoutes = {
  id: "public",
  children: [
    {
      Component: DynamicLayout,
      children: [
        {
          index: true,
          element: <Navigate to="/dashboards/home" />,
        },
        {
          path: "dashboards",
          children: [
            {
              index: true,
              element: <Navigate to="/dashboards/home" />,
            },
            {
              path: "home",
              lazy: async () => ({
                Component: (await import("app/pages/dashboards/home")).default,
              }),
            },
            {
              path: "explorer",
              lazy: async () => ({
                Component: (await import("app/pages/dashboards/explorer"))
                  .default,
              }),
            },
          ],
        },
      ],
    },
    // Old links keep working
    { path: "wallet", element: <Navigate to="/dashboards/wallet" replace /> },
    {
      path: "explorer",
      element: <Navigate to="/dashboards/explorer" replace />,
    },
    { path: "employer", element: <Navigate to="/payroll/employer" replace /> },
    { path: "employee", element: <Navigate to="/payroll/my-pay" replace /> },
    { path: "auditor", element: <Navigate to="/payroll/audit" replace /> },
  ],
};

export { publicRoutes };
