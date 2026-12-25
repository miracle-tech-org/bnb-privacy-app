import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout.jsx'
import { Home } from './pages/Home.jsx'
import { Employer } from './pages/Employer.jsx'
import { Employee } from './pages/Employee.jsx'
import { Auditor } from './pages/Auditor.jsx'
import { Wallet } from './pages/Wallet.jsx'
import { Explorer } from './pages/Explorer.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="employer" element={<Employer />} />
        <Route path="employee" element={<Employee />} />
        <Route path="auditor" element={<Auditor />} />
        <Route path="wallet" element={<Wallet />} />
        <Route path="explorer" element={<Explorer />} />
        <Route path="dashboard" element={<Navigate to="/wallet" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
