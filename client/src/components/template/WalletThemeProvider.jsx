// Import Dependencies
import {
  RainbowKitProvider,
  darkTheme,
  lightTheme,
} from "@rainbow-me/rainbowkit";

// Local Imports
import { useThemeContext } from "app/contexts/theme/context";

// ----------------------------------------------------------------------

// RainbowKit's modal follows the app theme: light/dark and the primary color.
export function WalletThemeProvider({ children }) {
  const { isDark, primaryColorScheme } = useThemeContext();
  const accent = {
    accentColor: isDark ? primaryColorScheme[500] : primaryColorScheme[600],
    accentColorForeground: "#fff",
    borderRadius: "medium",
    fontStack: "system",
  };

  // No initialChain: forcing the network during connect makes the whole connection fail if the
  // user rejects the network prompt. WalletGuard asks for the switch after sign-in instead.
  return (
    <RainbowKitProvider theme={isDark ? darkTheme(accent) : lightTheme(accent)}>
      {children}
    </RainbowKitProvider>
  );
}
