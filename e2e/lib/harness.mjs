// Shared Playwright harness for the e2e demos: a test wallet injected into the page (EIP-1193 + EIP-6963)
// whose signing happens here in Node with viem, so every transaction, sign-in and decryption permit is
// really signed, exactly as MetaMask would. Plus captions, steps with screenshots, and video handling.

import { chromium } from 'playwright';
import { mkdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createWalletClient, http } from 'viem';
import { bscTestnet, hardhat } from 'viem/chains';

export const CHAINS = { 31337: hardhat, 97: bscTestnet };

export async function startDemo({ name, rpcUrl, accounts, outDir, chain = hardhat }) {
  const videoDir = join(outDir, 'videos', `tmp-${name}`);
  const shotDir = join(outDir, 'screenshots');
  await rm(videoDir, { recursive: true, force: true });
  await mkdir(shotDir, { recursive: true });

  let current = accounts[0];
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: videoDir, size: { width: 1280, height: 800 } },
  });

  await context.exposeFunction('__testWalletSign', async (method, params) => {
    const wallet = createWalletClient({ account: current, chain, transport: http(rpcUrl) });
    if (method === 'eth_sendTransaction') {
      const tx = params[0];
      return wallet.sendTransaction({
        to: tx.to,
        data: tx.data,
        value: tx.value ? BigInt(tx.value) : 0n,
        gas: tx.gas ? BigInt(tx.gas) : undefined,
      });
    }
    if (method === 'eth_signTypedData_v4') {
      const { domain, types, primaryType, message } = JSON.parse(params[1]);
      delete types.EIP712Domain;
      return current.signTypedData({ domain, types, primaryType, message });
    }
    if (method === 'personal_sign') return current.signMessage({ message: { raw: params[0] } });
    throw new Error(`Unsupported signing method ${method}`);
  });

  await context.addInitScript(
    ({ address, rpcUrl, chainId }) => {
      const listeners = {};
      let id = 0;
      let approved = false; // like a real wallet: no accounts until the user approves
      const emit = (event, data) => (listeners[event] ?? []).forEach((fn) => fn(data));
      const provider = {
        async request({ method, params }) {
          switch (method) {
            case 'eth_requestAccounts':
              approved = true;
              return [address];
            case 'eth_accounts':
              return approved ? [address] : [];
            case 'eth_chainId':
              return '0x' + chainId.toString(16);
            case 'net_version':
              return String(chainId);
            case 'wallet_switchEthereumChain':
            case 'wallet_addEthereumChain':
              return null;
            case 'wallet_requestPermissions':
            case 'wallet_getPermissions':
              return [{ parentCapability: 'eth_accounts' }];
            case 'eth_sendTransaction':
            case 'eth_signTypedData_v4':
            case 'personal_sign':
              return window.__testWalletSign(method, params);
            default: {
              const res = await fetch(rpcUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params: params ?? [] }),
              });
              const json = await res.json();
              if (json.error) throw Object.assign(new Error(json.error.message), { code: json.error.code, data: json.error.data });
              return json.result;
            }
          }
        },
        on(event, fn) {
          (listeners[event] ??= []).push(fn);
        },
        removeListener(event, fn) {
          listeners[event] = (listeners[event] ?? []).filter((f) => f !== fn);
        },
      };
      window.ethereum = provider;
      window.__switchTestAccount = (next) => {
        address = next;
        emit('accountsChanged', [next]);
      };
      const info = {
        uuid: '6b1c6c8e-0000-4000-8000-000000000001',
        name: 'Test Wallet',
        icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="%23f0b90b"/></svg>',
        rdns: 'dev.test.wallet',
      };
      const announce = () =>
        window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: Object.freeze({ info, provider }) }));
      window.addEventListener('eip6963:requestProvider', announce);
      announce();
    },
    { address: accounts[0].address, rpcUrl, chainId: chain.id },
  );

  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
  page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));

  const results = [];
  let stepNo = 0;

  async function caption(text) {
    await page.evaluate((t) => {
      let el = document.getElementById('__demo_caption');
      if (!el) {
        el = document.createElement('div');
        el.id = '__demo_caption';
        el.style.cssText =
          'position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:2147483647;' +
          'background:rgba(0,0,0,.85);color:#fff;font:600 18px system-ui;padding:10px 18px;border-radius:10px;' +
          'pointer-events:none;max-width:90%;text-align:center';
        document.body.appendChild(el);
      }
      el.textContent = t;
    }, text);
  }

  async function step(title, fn) {
    stepNo++;
    const label = `${stepNo}. ${title}`;
    const file = (suffix = '') => join(shotDir, `${name}-${String(stepNo).padStart(2, '0')}${suffix}.png`);
    try {
      await caption(label);
      await page.waitForTimeout(700);
      const detail = await fn();
      if (detail) await caption(`${label}: ${detail}`);
      await page.waitForTimeout(1600);
      await page.screenshot({ path: file() });
      results.push({ step: label, ok: true, detail });
      console.log(`PASS  ${label}${detail ? ` → ${detail}` : ''}`);
    } catch (err) {
      await page.screenshot({ path: file('-FAILED') }).catch(() => {});
      results.push({ step: label, ok: false, detail: err.message.split('\n')[0] });
      console.log(`FAIL  ${label} → ${err.message.split('\n')[0]}`);
    }
  }

  /** Switch the injected wallet to another account, like picking one in MetaMask. */
  async function switchAccount(account) {
    current = account;
    await page.evaluate((addr) => window.__switchTestAccount(addr), account.address);
    // A new account is signed out until it signs in, so the account button gives way to "Connect Wallet"
    // (or, for an account that signed in before, shows the new address).
    await page.waitForFunction(
      (tail) => {
        const btn = document.querySelector('[data-testid="rk-account-button"]');
        return btn ? btn.textContent.toLowerCase().includes(tail) : true;
      },
      account.address.slice(-4).toLowerCase(),
      { timeout: 15000 },
    );
  }

  async function finish() {
    const passed = results.filter((r) => r.ok).length;
    await caption(`Done: ${passed}/${results.length} steps passed`);
    await page.waitForTimeout(2500);
    const video = page.video();
    await context.close();
    await browser.close();
    const finalVideo = join(outDir, 'videos', `${name}.webm`);
    await rename(await video.path(), finalVideo);
    await rm(videoDir, { recursive: true, force: true });
    console.log(`\n${passed}/${results.length} passed`);
    console.log('Video:', finalVideo);
    console.log('Screenshots:', shotDir);
    if (consoleErrors.length) {
      console.log(`\nBrowser console errors (${consoleErrors.length}):`);
      for (const e of [...new Set(consoleErrors)].slice(0, 15)) console.log(' -', e.slice(0, 300));
    }
    return passed === results.length;
  }

  return { page, step, caption, switchAccount, finish, results };
}

/**
 * Connects the test wallet and completes the SIWE sign-in. Works from either state:
 * not connected (connect, then sign) or connected but signed out (sign only).
 */
export async function connectAndSignIn(page) {
  const signButton = page.getByRole('dialog').getByRole('button', { name: /sign message/i });
  if (!(await page.getByTestId('rk-account-button').count())) {
    if (!(await signButton.count())) {
      await page.getByRole('button', { name: /connect wallet/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor({ timeout: 10000 });
      const wallet = dialog.getByText(/test wallet|browser wallet|injected/i).first();
      if (await wallet.count()) await wallet.click();
    }
    await signButton.waitFor({ timeout: 30000 });
    await signButton.click();
  }
  await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 20000 }).catch(() => {});
  await page.getByTestId('rk-account-button').waitFor({ timeout: 20000 });
}
