import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

// Deploys the confidential token (cUSD) and the payroll contract that pays in it.
export default buildModule('ConfidentialPayrollModule', (m) => {
  const token = m.contract('ConfidentialToken', ['Confidential USD', 'cUSD']);
  const payroll = m.contract('ConfidentialPayroll', [token]);
  return { token, payroll };
});
