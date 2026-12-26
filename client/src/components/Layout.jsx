import { Link, NavLink, Outlet } from 'react-router-dom'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import { WalletGuard } from './WalletGuard.jsx'

export function Layout() {
  return (
    <div className="app">
      <header className="header">
        <Link to="/" className="brand">
          <span className="brand-mark">◐</span> PayVeil
        </Link>
        <nav>
          <NavLink to="/employer">Employer</NavLink>
          <NavLink to="/employee">My pay</NavLink>
          <NavLink to="/auditor">Audit</NavLink>
          <NavLink to="/wallet">Wallet</NavLink>
          <NavLink to="/explorer">Explorer</NavLink>
        </nav>
        {/* Shows connect, sign-in, wrong-network warning, balance and account menu */}
        <ConnectButton chainStatus="icon" showBalance={{ smallScreen: false, largeScreen: true }} />
      </header>
      <WalletGuard />
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer muted small">
        PayVeil · confidential payroll on BNB Chain · encrypted with Zama FHEVM · amounts never leave your browser in clear
      </footer>
    </div>
  )
}
