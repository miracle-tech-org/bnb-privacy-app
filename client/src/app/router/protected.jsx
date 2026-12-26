// Import Dependencies
import { Navigate } from "react-router";

// Local Imports
import { AppLayout } from "app/layouts/AppLayout";
import { DynamicLayout } from "app/layouts/DynamicLayout";
import AuthGuard from "middleware/AuthGuard";

// ----------------------------------------------------------------------

// Pages that need a signed-in wallet
const protectedRoutes = {
  id: "protected",
  Component: AuthGuard,
  children: [
    // The dynamic layout supports both the main layout and the sideblock.
    {
      Component: DynamicLayout,
      children: [
        {
          path: "dashboards/wallet",
          lazy: async () => ({
            Component: (await import("app/pages/dashboards/wallet")).default,
          }),
        },
        {
          path: "payroll",
          children: [
            {
              index: true,
              element: <Navigate to="/payroll/employer" />,
            },
            {
              path: "employer",
              lazy: async () => ({
                Component: (await import("app/pages/payroll/employer")).default,
              }),
            },
            {
              path: "my-pay",
              lazy: async () => ({
                Component: (await import("app/pages/payroll/my-pay")).default,
              }),
            },
            {
              path: "audit",
              lazy: async () => ({
                Component: (await import("app/pages/payroll/audit")).default,
              }),
            },
          ],
        },
      ],
    },
    // The app layout supports only the main layout. Avoid using it for other layouts.
    {
      Component: AppLayout,
      children: [
        {
          path: "settings",
          lazy: async () => ({
            Component: (await import("app/pages/settings/Layout")).default,
          }),
          children: [
            {
              index: true,
              element: <Navigate to="/settings/general" />,
            },
            {
              path: "general",
              lazy: async () => ({
                Component: (await import("app/pages/settings/sections/General"))
                  .default,
              }),
            },
            {
              path: "appearance",
              lazy: async () => ({
                Component: (
                  await import("app/pages/settings/sections/Appearance")
                ).default,
              }),
            },
          ],
        },
      ],
    },
  ],
};

export { protectedRoutes };
