// Import Dependencies
import { RouterProvider } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";

// Local Imports
import { wagmiConfig } from "configs/wagmi.config";
import { AuthProvider } from "app/contexts/auth/Provider";
import { BreakpointProvider } from "app/contexts/breakpoint/Provider";
import { DecryptProvider } from "app/contexts/decrypt/Provider";
import { LocaleProvider } from "app/contexts/locale/Provider";
import { SidebarProvider } from "app/contexts/sidebar/Provider";
import { ThemeProvider } from "app/contexts/theme/Provider";
import { TxProvider } from "app/contexts/tx/Provider";
import { WalletThemeProvider } from "components/template/WalletThemeProvider";
import router from "app/router/router";

// ----------------------------------------------------------------------

const queryClient = new QueryClient();

function App() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <WalletThemeProvider>
            <AuthProvider>
              <DecryptProvider>
                <TxProvider>
                  <LocaleProvider>
                    <BreakpointProvider>
                      <SidebarProvider>
                        <RouterProvider router={router} />
                      </SidebarProvider>
                    </BreakpointProvider>
                  </LocaleProvider>
                </TxProvider>
              </DecryptProvider>
            </AuthProvider>
          </WalletThemeProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default App;
