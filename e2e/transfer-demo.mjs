// End-to-end test + video of a PRIVATE TOKEN TRANSFER on the local chain (Wallet page).
//
//   1. npm run chain
//   2. npm run contracts:deploy:local
//   3. npm run dev
//   4. npm run e2e:transfer               (APP_URL=http://localhost:3000 by default)
//
// Output: e2e/videos/transfer-demo.webm and e2e/screenshots/transfer-demo-*.png
// Two brand-new wallets (Alice and Bob) start with 0 coins.

import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { connectAndSignIn, startDemo } from './lib/harness.mjs';

const APP_URL = process.env.APP_URL ?? 'http://localhost:3000';
const RPC_URL = process.env.LOCAL_RPC_URL ?? 'http://127.0.0.1:8545';
const here = dirname(fileURLToPath(import.meta.url));

const alice = privateKeyToAccount(generatePrivateKey());
const bob = privateKeyToAccount(generatePrivateKey());
const { page, step, switchAccount, finish } = await startDemo({
  name: 'transfer-demo',
  rpcUrl: RPC_URL,
  accounts: [alice, bob],
  outDir: here,
});

const tokenPanel = () => page.getByTestId('token-panel');
const gasPanel = () => page.getByTestId('gas-panel');
const balance = () => page.getByTestId('token-balance');
const text = async (l) => (await l.innerText()).replace(/\s+/g, ' ').trim();
async function txDone(title) {
  const toast = page.getByTestId('toast').filter({ hasText: title }).last();
  await toast.getByText('Done').waitFor({ timeout: 90000 });
}
async function claimGas() {
  await gasPanel().getByRole('button', { name: /Get .* free/ }).click();
  await gasPanel().getByText(/enough for transactions/).waitFor({ timeout: 30000 });
  return text(gasPanel().locator('div').first());
}
async function send(to, amount) {
  const panel = page.getByTestId('send-panel');
  await panel.getByPlaceholder(/Recipient/).fill(to);
  await panel.getByPlaceholder(/Amount/).fill(amount);
  await page.waitForTimeout(600);
  await panel.getByRole('button', { name: /^Send$/ }).click();
  await txDone(`Send ${amount} cUSD privately`);
}
const decrypt = () => page.getByTestId('reveal-balance').click();

await page.goto(APP_URL);

await step('App is running, API online', async () => {
  await page.getByText(/API:\s*online/).waitFor({ timeout: 20000 });
  return 'landing page';
});

await step('Alice connects her brand-new wallet and signs in', async () => {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Wallet', exact: true }).click();
  await connectAndSignIn(page);
  await gasPanel().waitFor({ timeout: 20000 });
  return `Alice = ${alice.address.slice(0, 8)}…`;
});

await step('Her gas balance is 0, so she claims free gas from our faucet', claimGas);

await step('Alice gets 10,000 test cUSD', async () => {
  await tokenPanel().getByRole('button', { name: /Get 10,000 test cUSD/ }).click();
  await txDone('Claim 10,000 test cUSD');
  return `balance shows "${await text(balance())}" (encrypted on-chain)`;
});

await step('Alice decrypts her own balance (signs a free permit)', async () => {
  await decrypt();
  await balance().getByText('10,000').waitFor({ timeout: 30000 });
  return text(balance());
});

await step('Alice sends 250 cUSD to Bob privately', async () => {
  await send(bob.address, '250');
  await decrypt();
  await balance().getByText('9,750').waitFor({ timeout: 30000 });
  return `Alice's balance is now ${await text(balance())}`;
});

await step('What the public sees: addresses, but the amount is encrypted', async () => {
  const view = page.getByTestId('public-view');
  await view.scrollIntoViewIfNeeded();
  const t = await text(view);
  if (/250/.test(t)) throw new Error('The amount leaked in the public view!');
  return t.match(/Amount.*?\(encrypted handle\)/)?.[0] ?? 'amount is encrypted';
});

await step('Transactions are logged by hash only (MongoDB)', async () => {
  const list = page.getByTestId('tx-list');
  await list.getByText('transfer', { exact: true }).waitFor({ timeout: 15000 });
  await list.scrollIntoViewIfNeeded();
  return text(list);
});

await step('Switch the wallet to Bob', async () => {
  await switchAccount(bob);
  await connectAndSignIn(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await balance().getByText(/Encrypted/).waitFor({ timeout: 15000 });
  if (await page.getByTestId('public-view').count()) throw new Error("Alice's transfer details are still shown to Bob");
  return `Bob = ${bob.address.slice(0, 8)}…, clean screen, balance hidden`;
});

await step('Bob decrypts his balance: he received 250 cUSD', async () => {
  await decrypt();
  await balance().getByText(/^250/).waitFor({ timeout: 30000 });
  return text(balance());
});

await step('Bob has 0 gas too, so he claims from the faucet', claimGas);

await step('Bob sends 100 cUSD back to Alice', async () => {
  await send(alice.address, '100');
  await decrypt();
  await balance().getByText(/^150/).waitFor({ timeout: 30000 });
  return `Bob's balance is now ${await text(balance())}`;
});

await step('Back to Alice: she decrypts 9,850 cUSD (10,000 − 250 + 100)', async () => {
  await switchAccount(alice);
  await connectAndSignIn(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await decrypt();
  await balance().getByText('9,850').waitFor({ timeout: 30000 });
  return text(balance());
});

const ok = await finish();
process.exit(ok ? 0 : 1);
