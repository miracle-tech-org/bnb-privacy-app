// End-to-end check of the wallet's network handling, the part real MetaMask users hit first:
//   the wallet starts on Ethereum, the app's network is unknown to it, and the user rejects the first
//   network prompt. The app must still connect, sign in, show a "switch network" banner, and work
//   after one click.
//
//   npm run e2e:network          (APP_URL=http://localhost:3000 by default; local chain)

import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { connectAndSignIn, startDemo } from './lib/harness.mjs';

const APP_URL = process.env.APP_URL ?? 'http://localhost:3000';
const RPC_URL = process.env.LOCAL_RPC_URL ?? 'http://127.0.0.1:8545';
const here = dirname(fileURLToPath(import.meta.url));
const user = privateKeyToAccount(generatePrivateKey());

const { page, step, finish } = await startDemo({ name: 'wallet-network', rpcUrl: RPC_URL, accounts: [user], outDir: here });

// The user clicks "Cancel" on both automatic network prompts (while connecting, then after sign-in),
// like a MetaMask user put off by the "add network" screen. Only the banner button is accepted.
await page.addInitScript(() => {
  let rejections = 0;
  const wrap = () => {
    const p = window.ethereum;
    if (!p || p.__rejectOnce) return;
    const request = p.request.bind(p);
    p.request = async (args) => {
      if (rejections < 2 && /^wallet_(switch|add)EthereumChain$/.test(args.method)) {
        rejections++;
        throw Object.assign(new Error('User rejected the request.'), { code: 4001 });
      }
      return request(args);
    };
    p.__rejectOnce = true;
  };
  wrap();
});

const chainOf = () => page.evaluate(() => window.__testWalletChain());
const banner = () => page.getByTestId('wrong-network');

await page.goto(`${APP_URL}/wallet`);

await step('Wallet on Ethereum connects and signs in anyway', async () => {
  await connectAndSignIn(page);
  if ((await chainOf()) !== 1) throw new Error('expected the wallet to still be on Ethereum');
  return `signed in while the wallet is on chain ${await chainOf()}`;
});

await step('User rejected the network prompt: a banner explains and offers a button', async () => {
  await banner().waitFor({ timeout: 15000 });
  return (await banner().innerText()).replace(/\s+/g, ' ');
});

await step('One click on "Switch": the wallet moves and the banner goes away', async () => {
  await page.getByTestId('switch-network').click();
  await banner().waitFor({ state: 'detached', timeout: 15000 });
  return `wallet on chain ${await chainOf()}`;
});

await step('Transactions work: free gas, then 10,000 test cUSD', async () => {
  const gas = page.getByTestId('gas-panel');
  await gas.getByRole('button', { name: /Get .* free/ }).click();
  await gas.getByText(/enough for transactions/).waitFor({ timeout: 30000 });
  await page.getByTestId('claim').click();
  await page.getByTestId('toast').filter({ hasText: 'Claim' }).getByText('Done').waitFor({ timeout: 60000 });
  return 'claim confirmed';
});

await step('Decryption works (permit signed on the right network)', async () => {
  await page.getByTestId('reveal-balance').click();
  await page.getByTestId('token-balance').getByText('10,000').waitFor({ timeout: 30000 });
  return (await page.getByTestId('token-balance').innerText()).trim();
});

process.exit((await finish()) ? 0 : 1);
