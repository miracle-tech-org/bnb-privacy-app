// Shared Playwright harness for the e2e demos: a test wallet injected into the page (EIP-1193 + EIP-6963)
// whose signing happens here in Node with viem, so every transaction, sign-in and decryption permit is
// really signed, exactly as MetaMask would. Plus captions, steps with screenshots, and video handling.
//
// The wallet is deliberately as strict as MetaMask: it starts on Ethereum mainnet, doesn't know the app's
// network until the app adds it (error 4902), and refuses to send a transaction or sign typed data
// for any network but the active one. So these demos catch network-handling bugs a real user would hit.

import { chromium } from 'playwright';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createWalletClient, http } from 'viem';
import { bscTestnet, hardhat } from 'viem/chains';

export const CHAINS = { 31337: hardhat, 97: bscTestnet };

export async function startDemo({ name, rpcUrl, accounts, outDir, chain = hardhat, startChainId = 1 }) {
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
    ({ address, rpcUrl, chainId, startChainId }) => {
      const listeners = {};
      let id = 0;
      let approved = false; // like a real wallet: no accounts until the user approves
      let active = startChainId; // the network the wallet is on
      const known = new Set([1, startChainId]); // networks the wallet knows (MetaMask: Ethereum + added ones)
      // Like MetaMask: for a moment after a connect or network switch, signature requests are refused with
      // 4100 "not authorized" even though the permission is granted. The app must ride this out.
      let settlingUntil = 0;
      const settle = () => (settlingUntil = Date.now() + 400);
      const settling = () => Date.now() < settlingUntil;
      const notAuthorized = () => fail(4100, 'The requested account and/or method has not been authorized by the user.');
      const hex = (n) => '0x' + n.toString(16);
      const emit = (event, data) => (listeners[event] ?? []).forEach((fn) => fn(data));
      const fail = (code, message) => Object.assign(new Error(message), { code });
      const activate = (next) => {
        if (next === active) return;
        active = next;
        settle();
        emit('chainChanged', hex(next));
      };
      const provider = {
        async request({ method, params }) {
          switch (method) {
            case 'eth_requestAccounts':
              if (!approved) settle();
              approved = true;
              return [address];
            case 'eth_accounts':
              return approved ? [address] : [];
            case 'eth_chainId':
              return hex(active);
            case 'net_version':
              return String(active);
            case 'wallet_switchEthereumChain': {
              const next = Number(params[0].chainId);
              if (!known.has(next)) throw fail(4902, `Unrecognized chain ID "${params[0].chainId}". Try adding the chain using wallet_addEthereumChain first.`);
              activate(next);
              return null;
            }
            case 'wallet_addEthereumChain': {
              const next = Number(params[0].chainId);
              if (!params[0].rpcUrls?.length) throw fail(-32602, 'Expected an array with at least one valid string HTTPS url \'rpcUrls\'');
              known.add(next);
              activate(next); // MetaMask offers to switch right after adding
              return null;
            }
            case 'wallet_requestPermissions':
            case 'wallet_getPermissions':
              return [{ parentCapability: 'eth_accounts' }];
            case 'eth_sendTransaction':
              // The test signer signs for the app's chain; on any other network this would be a real bug
              if (active !== chainId) throw fail(-32603, `Test wallet is on chain ${active}: the app sent a transaction without switching to ${chainId}`);
              return window.__testWalletSign(method, params);
            case 'eth_signTypedData_v4': {
              if (settling()) throw notAuthorized();
              const domainChain = JSON.parse(params[1]).domain?.chainId;
              if (domainChain !== undefined && Number(domainChain) !== active)
                throw fail(-32603, `Provided chainId "${Number(domainChain)}" must match the active chainId "${active}"`);
              return window.__testWalletSign(method, params);
            }
            case 'personal_sign':
              if (settling()) throw notAuthorized();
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
      window.__testWalletChain = () => active;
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
    { address: accounts[0].address, rpcUrl, chainId: chain.id, startChainId },
  );

  const page = await context.newPage();
  // Seconds since the video started, per step: lets a video editor cut the recording into scenes
  const videoStart = Date.now();
  const timings = [];
  const now = () => (Date.now() - videoStart) / 1000;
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
    const start = now();
    try {
      await caption(label);
      await page.waitForTimeout(700);
      const detail = await fn();
      if (detail) await caption(`${label}: ${detail}`);
      await page.waitForTimeout(1600);
      await page.screenshot({ path: file() });
      results.push({ step: label, ok: true, detail });
      timings.push({ step: stepNo, title, detail, start, end: now() });
      console.log(`PASS  ${label}${detail ? ` → ${detail}` : ''}`);
    } catch (err) {
      await page.screenshot({ path: file('-FAILED') }).catch(() => {});
      results.push({ step: label, ok: false, detail: err.message.split('\n')[0] });
      console.log(`FAIL  ${label} → ${err.message.split('\n').slice(0, 8).join('\n      ')}`);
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
    await writeFile(join(outDir, 'videos', `${name}.timings.json`), JSON.stringify(timings, null, 2));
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
 * Connects the test wallet and completes the sign-in (SIWE), from any state: not connected, or connected
 * but signed out (e.g. after switching accounts). The app asks for the signature by itself; the
 * "Sign in" button is used only as a fallback, like a user would.
 */
export async function connectAndSignIn(page) {
  const connected = (await page.getByTestId('rk-account-button').count()) + (await page.getByRole('button', { name: /wrong network/i }).count());
  if (!connected) {
    await page.getByRole('button', { name: /connect wallet/i }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ timeout: 10000 });
    await dialog.getByText(/test wallet|browser wallet|injected/i).first().click();
    // Connected: the account button, or RainbowKit's 'Wrong network' button if the wallet stayed elsewhere
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('button')].some(
          (b) => b.offsetParent && (b.dataset.testid === 'rk-account-button' || /wrong network/i.test(b.textContent)),
        ),
      null,
      { timeout: 20000 },
    );
  }
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    await page.waitForTimeout(400);
    const gate = await page.locator('.gate').count();
    if (!gate) return;
    const button = page.getByTestId('sign-in');
    if ((await button.count()) && (await button.isEnabled({ timeout: 500 }).catch(() => false))) await button.click({ timeout: 1000 }).catch(() => {});
  }
  throw new Error('Sign-in did not complete');
}
