import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import { RainbowKitProvider, darkTheme, lightTheme } from '@rainbow-me/rainbowkit'
import '@rainbow-me/rainbowkit/styles.css'
import { wagmiConfig } from './config/wagmi.js'
import { AuthProvider } from './providers/AuthProvider.jsx'
import { DecryptProvider } from './providers/DecryptProvider.jsx'
import { TxProvider } from './providers/TxProvider.jsx'
import App from './App.jsx'
import './styles/index.css'

const queryClient = new QueryClient()

// BNB yellow accent with dark text, to match the app buttons
const accent = { accentColor: '#f0b90b', accentColorForeground: '#111' }

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {/* No initialChain: forcing the network during connect makes the whole connection fail if the
              user rejects the network prompt. WalletGuard asks for the switch after sign-in instead. */}
          <RainbowKitProvider
            theme={{ lightMode: lightTheme(accent), darkMode: darkTheme(accent) }}
          >
            <DecryptProvider>
              <TxProvider>
                <BrowserRouter>
                  <App />
                </BrowserRouter>
              </TxProvider>
            </DecryptProvider>
          </RainbowKitProvider>
        </AuthProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
)
