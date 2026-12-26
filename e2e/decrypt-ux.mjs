// End-to-end check of the "Decrypt my balance" experience:
//   - one free signature (the Zama decryption permit) unlocks decryption for the day
//   - after a page reload, values decrypt again with NO new signature
//   - with a saved permit, decryption works even if the wallet moved to another network meanwhile
//   - a page with nothing to decrypt (Audit, for a non-auditor) never shows an endless "Loading…"
//   - the test wallet refuses signatures for a moment after connect/switch (4100), like MetaMask;
//     the app must ride that out instead of failing or doing nothing
//
//   npm run e2e:decrypt          (APP_URL=http://localhost:3000 by default; local chain)

import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { connectAndSignIn, startDemo } from './lib/harness.mjs';

const APP_URL = process.env.APP_URL ?? 'http://localhost:3000';
const RPC_URL = process.env.LOCAL_RPC_URL ?? 'http://127.0.0.1:8545';
const here = dirname(fileURLToPath(import.meta.url));
const user = privateKeyToAccount(generatePrivateKey());

const { page, step, finish } = await startDemo({ name: 'decrypt-ux', rpcUrl: RPC_URL, accounts: [user], outDir: here });

// Count what the app asks the wallet for, across reloads (kept in localStorage)
await page.addInitScript(() => {
  const p = window.ethereum;
  if (!p || p.__counted) return;
  const request = p.request.bind(p);
  p.request = (args) => {
    if (/^(eth_signTypedData_v4|wallet_switchEthereumChain|wallet_addEthereumChain)$/.test(args.method)) {
      const all = JSON.parse(localStorage.getItem('__walletCalls') ?? '{}');
      all[args.method] = (all[args.method] ?? 0) + 1;
      localStorage.setItem('__walletCalls', JSON.stringify(all));
    }
    return request(args);
  };
  p.__counted = true;
});
const calls = () => page.evaluate(() => JSON.parse(localStorage.getItem('__walletCalls') ?? '{}'));
const permits = async () => (await calls()).eth_signTypedData_v4 ?? 0;

const balance = () => page.getByTestId('token-balance');
const button = () => page.getByTestId('reveal-balance');
const text = async (l) => (await l.innerText()).replace(/\s+/g, ' ').trim();

await page.goto(`${APP_URL}/wallet`);

await step('Connect, sign in, get gas and 10,000 test cUSD', async () => {
  await connectAndSignIn(page);
  const gas = page.getByTestId('gas-panel');
  await gas.getByRole('button', { name: /Get .* free/ }).click();
  await gas.getByText(/enough for transactions/).waitFor({ timeout: 30000 });
  await page.getByTestId('token-panel').getByRole('button', { name: /Get 10,000 test cUSD/ }).click();
  await page.getByTestId('toast').filter({ hasText: 'Claim 10,000 test cUSD' }).last().getByText('Done').waitFor({ timeout: 90000 });
  return `balance: ${await text(balance())}`;
});

await step('The button says what will happen before it is clicked', async () => {
  await button().waitFor();
  const label = await text(button());
  if (!/Decrypt my balance/.test(label) || !/1 signature \/ day/.test(label)) throw new Error(`unexpected label "${label}"`);
  if (!(await button().isEnabled())) throw new Error('button disabled although the balance is loaded');
  return `"${label}"`;
});

await step('One click: one free signature, then the clear balance', async () => {
  const before = await permits();
  await button().click();
  await balance().getByText('10,000').waitFor({ timeout: 30000 });
  const signed = (await permits()) - before;
  // The test wallet refuses the first attempt right after a network switch (4100), so 1 or 2 requests
  if (signed < 1 || signed > 2) throw new Error(`expected one permit, wallet saw ${signed} requests`);
  if (await page.locator('.error').count()) throw new Error(`error shown: ${await text(page.locator('.error').first())}`);
  return `${await text(balance())} after ${signed} wallet request(s)`;
});

await step('Reload the page: decrypted again automatically, no new signature', async () => {
  const before = await permits();
  await page.reload();
  await connectAndSignIn(page); // restores the saved session, no prompt
  await balance().getByText('10,000').waitFor({ timeout: 30000 });
  const after = await permits();
  if (after !== before) throw new Error(`wallet was asked to sign ${after - before} more time(s)`);
  return `${await text(balance())}, 0 new signatures`;
});

await step('Wallet moved to another network: still decrypts, no new signature', async () => {
  await page.evaluate(() => window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x1' }] }));
  const before = await permits();
  await page.reload();
  await connectAndSignIn(page);
  await balance().getByText('10,000').waitFor({ timeout: 30000 });
  if ((await permits()) !== before) throw new Error('the wallet was asked to sign again');
  return `balance ${await text(balance())}, 0 new signatures`;
});

await step('Audit page for a wallet that audits nothing: no endless "Loading…"', async () => {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Audit', exact: true }).click();
  await page.getByText('No companies to audit').waitFor({ timeout: 15000 });
  if (await page.getByText('Loading encrypted values').count()) throw new Error('the button still says it is loading');
  return 'shows "No companies to audit" and the address to share';
});

process.exit((await finish()) ? 0 : 1);
