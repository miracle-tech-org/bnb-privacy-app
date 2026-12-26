// End-to-end test + video of CONFIDENTIAL PAYROLL on the local chain, across all four roles.
//
//   1. npm run chain                      (local Hardhat node with the Zama mock stack)
//   2. npm run contracts:deploy:local     (deploys token + payroll, syncs ABIs and addresses)
//   3. npm run dev                        (client/.env VITE_CHAIN_ID=31337, server/.env CHAIN_ID=31337)
//   4. npm run e2e:payroll                (APP_URL=http://localhost:3000 by default)
//
// Output: e2e/videos/payroll-demo.webm and e2e/screenshots/payroll-*.png
//
// Cast (brand-new wallets, 0 coins each):
//   Alice = employer, Bob and Carol = employees, Dave = auditor.

import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { CHAINS, connectAndSignIn, startDemo } from './lib/harness.mjs';

const APP_URL = process.env.APP_URL ?? 'http://localhost:3000';
// --chain 97 runs the same demo against BSC testnet (the app and server must be set to 97 too)
const chainArg = process.argv.indexOf('--chain');
const chain = CHAINS[chainArg > 0 ? Number(process.argv[chainArg + 1]) : 31337];
if (!chain) throw new Error('Unknown --chain. Use 31337 (local) or 97 (BSC testnet).');
const RPC_URL =
  chain.id === 31337
    ? (process.env.LOCAL_RPC_URL ?? 'http://127.0.0.1:8545')
    : (process.env.BSC_TESTNET_RPC_URL ?? 'https://data-seed-prebsc-1-s1.bnbchain.org:8545');
// Real network + Zama relayer: blocks and decryptions take longer than on the local mock
const SLOW = chain.id === 31337 ? 1 : 4;
const here = dirname(fileURLToPath(import.meta.url));

const alice = privateKeyToAccount(generatePrivateKey());
const bob = privateKeyToAccount(generatePrivateKey());
const carol = privateKeyToAccount(generatePrivateKey());
const dave = privateKeyToAccount(generatePrivateKey());

const { page, step, switchAccount, finish } = await startDemo({
  name: chain.id === 31337 ? 'payroll-demo' : 'payroll-demo-bsc-testnet',
  rpcUrl: RPC_URL,
  accounts: [alice, bob, carol, dave],
  outDir: here,
  chain,
});

const byTest = (id) => page.getByTestId(id);
const text = async (locator) => (await locator.innerText()).replace(/\s+/g, ' ').trim();
const nav = (name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).click();
// The page toasts every transaction; wait until the latest one succeeds (or fail on an error toast)
async function txDone(title) {
  const toast = byTest('toast').filter({ hasText: title }).last();
  await toast.waitFor({ timeout: 20000 * SLOW });
  await Promise.race([
    toast.getByText('Done').waitFor({ timeout: 90000 * SLOW }),
    toast
      .locator(':scope.toast-error')
      .waitFor({ timeout: 90000 * SLOW })
      .then(async () => {
        throw new Error(`${title} failed: ${await text(toast)}`);
      }),
  ]);
}
async function reveal(label) {
  await page.getByRole('button', { name: new RegExp(label) }).first().click();
}

// ---------------- The demo ----------------

await page.goto(APP_URL);

await step('BNB Privacy landing page: who can see what', async () => {
  await page.getByText(/API:\s*online/).waitFor({ timeout: 20000 * SLOW });
  await page.locator('.matrix').scrollIntoViewIfNeeded();
  return 'roles + privacy matrix';
});

await step('Alice (employer) connects and signs in with her wallet', async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await nav('Employer');
  await connectAndSignIn(page);
  await byTest('create-company').waitFor({ timeout: 20000 * SLOW });
  // Her wallet started on Ethereum (like MetaMask): the app must have moved it to its own network
  await byTest('wrong-network').waitFor({ state: 'detached', timeout: 20000 * SLOW });
  const walletChain = await page.evaluate(() => window.__testWalletChain());
  if (walletChain !== chain.id) throw new Error(`wallet still on chain ${walletChain}`);
  return `Alice = ${alice.address.slice(0, 8)}…, signed in (SIWE, free), wallet switched from Ethereum to chain ${walletChain}`;
});

await step('She has 0 gas, so she claims free gas from the faucet', async () => {
  await nav('Wallet');
  const gas = byTest('gas-panel');
  await gas.getByRole('button', { name: /Get .* free/ }).click();
  await gas.getByText(/enough for transactions/).waitFor({ timeout: 30000 * SLOW });
  return await text(gas.locator('div').first());
});

await step('Alice creates her company', async () => {
  await nav('Employer');
  await byTest('create-company').getByPlaceholder('Company name').fill('Acme Labs');
  await byTest('create-company').getByRole('button', { name: 'Create company' }).click();
  await txDone('Create Acme Labs');
  await byTest('company-name').getByText('Acme Labs').waitFor({ timeout: 20000 * SLOW });
  return 'company name is public, money is not';
});

await step('She funds the treasury with 10,000 test cUSD', async () => {
  await byTest('setup').getByRole('button', { name: /Get 10,000 test cUSD/ }).click();
  await txDone('Get 10,000 test cUSD');
  return `treasury: ${await text(byTest('treasury'))}`;
});

await step('She authorizes the payroll contract to pay from her treasury', async () => {
  await byTest('setup').getByRole('button', { name: 'Authorize payroll' }).click();
  await txDone('Authorize payroll contract');
  await byTest('run-payroll-btn').waitFor({ state: 'visible' });
  return 'operator approval, valid one year';
});

async function addEmployee(account, name, role, salary) {
  // The form opens in a modal from the employees table toolbar
  await byTest('employees').getByRole('button', { name: 'Add employee' }).click();
  const form = byTest('add-employee');
  await form.waitFor();
  await form.getByPlaceholder(/Wallet address/).fill(account.address);
  await form.getByPlaceholder(/Name/).fill(name);
  await form.getByPlaceholder(/Role/).fill(role);
  await form.getByPlaceholder(/Salary/).fill(salary);
  await page.waitForTimeout(500);
  await form.getByRole('button', { name: /Add with encrypted salary/ }).click();
  await txDone(`Add ${name}`);
  await form.waitFor({ state: 'detached', timeout: 10000 });
  await byTest('employees').getByText(name).waitFor({ timeout: 20000 * SLOW });
}

await step('Alice adds Bob: 3,000 cUSD, encrypted in her browser', async () => {
  await addEmployee(bob, 'Bob', 'Engineer', '3000');
  return `row shows ${await text(byTest('row-salary').first())}`;
});

await step('…and Carol: 4,500 cUSD', async () => {
  await addEmployee(carol, 'Carol', 'Designer', '4500');
  return `${await byTest('employee-row').count()} employees`;
});

await step('Alice sets Dave as her auditor', async () => {
  const card = byTest('auditor-settings');
  await card.scrollIntoViewIfNeeded();
  await card.getByPlaceholder(/Auditor wallet/).fill(dave.address);
  await card.getByRole('button', { name: 'Set auditor' }).click();
  await txDone('Set auditor');
  await card.getByText(/Current auditor/).waitFor({ timeout: 15000 });
  return 'auditor can decrypt totals only';
});

await step('Payday: one click pays everyone, amounts stay encrypted', async () => {
  const card = byTest('run-payroll');
  await card.scrollIntoViewIfNeeded();
  await byTest('run-payroll-btn').click();
  await txDone('Run payroll');
  await byTest('history').getByText('#1').waitFor({ timeout: 20000 * SLOW });
  await byTest('history').scrollIntoViewIfNeeded();
  return await text(byTest('history').locator('tbody tr').first());
});

await step('Alice reveals her numbers (signs one free permit)', async () => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await reveal('Reveal amounts');
  await byTest('total-salaries').getByText('7,500').waitFor({ timeout: 30000 * SLOW });
  await byTest('treasury').getByText('2,500').waitFor({ timeout: 30000 * SLOW });
  const total = await text(byTest('total-salaries'));
  const paid = await text(byTest('total-paid'));
  const treasury = await text(byTest('treasury'));
  if (!/7,500/.test(paid)) throw new Error(`paid so far should be 7,500, got ${paid}`);
  return `payroll ${total} · paid ${paid} · treasury ${treasury}`;
});

await step('Bob switches in: he sees his own pay', async () => {
  await switchAccount(bob);
  await nav('My pay');
  await connectAndSignIn(page);
  await byTest('job').waitFor({ timeout: 20000 * SLOW });
  await reveal('Reveal my pay');
  await byTest('my-salary').getByText('3,000').waitFor({ timeout: 30000 * SLOW });
  await byTest('my-payslip').getByText('3,000').waitFor({ timeout: 30000 * SLOW });
  await byTest('my-balance').getByText('3,000').waitFor({ timeout: 30000 * SLOW });
  return `salary ${await text(byTest('my-salary'))} · payslip ${await text(byTest('my-payslip'))} · wallet ${await text(byTest('my-balance'))}`;
});

await step("…but nothing about Carol's salary or the company total", async () => {
  const body = await text(page.locator('main'));
  if (/4,500|7,500/.test(body)) throw new Error('Bob can see amounts that are not his!');
  return 'no 4,500 and no 7,500 anywhere on his screen';
});

await step('Carol sees only her own pay', async () => {
  await switchAccount(carol);
  await connectAndSignIn(page);
  await byTest('job').waitFor({ timeout: 20000 * SLOW });
  await reveal('Reveal my pay');
  await byTest('my-salary').getByText('4,500').waitFor({ timeout: 30000 * SLOW });
  if (/3,000|7,500/.test(await text(page.locator('main')))) throw new Error('Carol can see amounts that are not hers!');
  return `salary ${await text(byTest('my-salary'))}`;
});

await step('Dave (auditor) verifies the totals', async () => {
  await switchAccount(dave);
  await nav('Audit');
  await connectAndSignIn(page);
  await byTest('audited-company').waitFor({ timeout: 20000 * SLOW });
  await reveal('Reveal totals');
  await byTest('audit-total').getByText('7,500').waitFor({ timeout: 30000 * SLOW });
  await byTest('audit-paid').getByText('7,500').waitFor({ timeout: 30000 * SLOW });
  return `payroll ${await text(byTest('audit-total'))} · paid ${await text(byTest('audit-paid'))}`;
});

await step('Dave tries to decrypt a single salary: refused by the contract', async () => {
  await byTest('try-decrypt').scrollIntoViewIfNeeded();
  await byTest('try-decrypt').click();
  await byTest('try-decrypt-result').waitFor({ timeout: 30000 * SLOW });
  if (/3,000|4,500/.test(await text(page.locator('main')))) throw new Error('Auditor sees an individual salary!');
  return await text(byTest('try-decrypt-result'));
});

const ok = await finish();
process.exit(ok ? 0 : 1);
