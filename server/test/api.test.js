// API tests: wallet sign-in, auth guards, on-chain owner checks and the verified transaction log.
// Needs MongoDB and the local chain with contracts deployed:
//   npm run chain  →  npm run contracts:deploy:local  →  npm test --prefix server
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { readFileSync } from 'node:fs';

process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/bnb-privacy-hackathon-test';
process.env.CHAIN_ID = '31337';
process.env.RPC_URL ??= 'http://127.0.0.1:8545';
process.env.CLIENT_ORIGIN = 'http://localhost:3000';
process.env.NODE_ENV = 'test';
process.env.FAUCET_PRIVATE_KEY = '';

const { createWalletClient, http, parseAbi } = await import('viem');
const { generatePrivateKey, privateKeyToAccount } = await import('viem/accounts');
const { hardhat } = await import('viem/chains');
const { createSiweMessage } = await import('viem/siwe');
const mongoose = (await import('mongoose')).default;
const { createApp } = await import('../src/app.js');

const deployments = JSON.parse(readFileSync(new URL('../src/contracts/deployments.json', import.meta.url), 'utf8'));
const PAYROLL = deployments['31337']?.ConfidentialPayroll;

// Hardhat account #1 pays gas for the test company (well-known public test key)
const funder = privateKeyToAccount('0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d');

let server;
let base;

async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

async function signIn(account) {
  const { body } = await api('/auth/nonce');
  const message = createSiweMessage({
    address: account.address,
    chainId: 31337,
    domain: 'localhost:3000',
    nonce: body.nonce,
    uri: 'http://localhost:3000',
    version: '1',
    statement: 'Sign in to BNB Privacy',
  });
  const signature = await account.signMessage({ message });
  return api('/auth/verify', { method: 'POST', body: { message, signature } });
}

describe('API', { skip: !PAYROLL && 'deploy contracts to the local chain first' }, () => {
  before(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();
    server = createApp().listen(0);
    base = `http://127.0.0.1:${server.address().port}/api`;
  });

  after(async () => {
    server?.close();
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  });

  it('reports health with chain and payroll address', async () => {
    const { status, body } = await api('/health');
    assert.equal(status, 200);
    assert.equal(body.chainId, 31337);
    assert.equal(body.payroll, PAYROLL);
  });

  it('signs in with a wallet signature', async () => {
    const account = privateKeyToAccount(generatePrivateKey());
    const { status, body } = await signIn(account);
    assert.equal(status, 200);
    assert.ok(body.token);
    const me = await api('/auth/me', { token: body.token });
    assert.equal(me.body.address, account.address.toLowerCase());
  });

  it('rejects a reused nonce, a wrong domain and a forged signature', async () => {
    const account = privateKeyToAccount(generatePrivateKey());
    const other = privateKeyToAccount(generatePrivateKey());
    const { body } = await api('/auth/nonce');
    const make = (domain) =>
      createSiweMessage({ address: account.address, chainId: 31337, domain, nonce: body.nonce, uri: `http://${domain}`, version: '1' });

    const evil = make('evil.example');
    assert.equal((await api('/auth/verify', { method: 'POST', body: { message: evil, signature: await account.signMessage({ message: evil }) } })).status, 400);

    const good = make('localhost:3000');
    const forged = await other.signMessage({ message: good });
    assert.equal((await api('/auth/verify', { method: 'POST', body: { message: good, signature: forged } })).status, 401);

    // The nonce was used by the failed attempt above, so even a valid signature is refused now
    const valid = await account.signMessage({ message: good });
    assert.equal((await api('/auth/verify', { method: 'POST', body: { message: good, signature: valid } })).status, 401);
  });

  it('requires sign-in for writes and rejects tampered tokens', async () => {
    assert.equal((await api('/users/me', { method: 'PUT', body: { displayName: 'x' } })).status, 401);
    const { body } = await signIn(privateKeyToAccount(generatePrivateKey()));
    const tampered = body.token.replace(/^0x[0-9a-f]{4}/, '0x0000');
    assert.equal((await api('/users/me', { method: 'PUT', token: tampered, body: { displayName: 'x' } })).status, 401);
    const empty = await api('/users/me', { token: body.token });
    assert.equal(empty.status, 200);
    assert.equal(empty.body.displayName, '');
    const ok = await api('/users/me', { method: 'PUT', token: body.token, body: { displayName: 'Alice' } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.displayName, 'Alice');
  });

  it('lets only the on-chain company owner manage employee labels, and logs only own transactions', async () => {
    const wallet = createWalletClient({ account: funder, chain: hardhat, transport: http(process.env.RPC_URL) });
    const abi = parseAbi(['function createCompany(string name) returns (uint256)', 'function companyCount() view returns (uint256)']);
    const hash = await wallet.writeContract({ address: PAYROLL, abi, functionName: 'createCompany', args: ['API Test Co'] });
    const { createPublicClient } = await import('viem');
    const pc = createPublicClient({ chain: hardhat, transport: http(process.env.RPC_URL) });
    await pc.waitForTransactionReceipt({ hash });
    const companyId = Number(await pc.readContract({ address: PAYROLL, abi, functionName: 'companyCount' }));

    const owner = (await signIn(funder)).body.token;
    const stranger = (await signIn(privateKeyToAccount(generatePrivateKey()))).body.token;
    const employee = privateKeyToAccount(generatePrivateKey()).address;

    const saved = await api(`/companies/${companyId}/labels/${employee}`, { method: 'PUT', token: owner, body: { name: 'Bob', role: 'Engineer' } });
    assert.equal(saved.status, 200);
    assert.equal((await api(`/companies/${companyId}/labels`, { token: owner })).body[0].name, 'Bob');
    assert.equal((await api(`/companies/${companyId}/labels`, { token: stranger })).status, 403);
    assert.equal((await api(`/companies/999999/labels`, { token: owner })).status, 404);

    // Transaction log: the owner can log their own tx, the stranger cannot claim it
    assert.equal((await api('/transactions', { method: 'POST', token: stranger, body: { txHash: hash, action: 'create-company' } })).status, 403);
    assert.equal((await api('/transactions', { method: 'POST', token: owner, body: { txHash: hash, action: 'create-company' } })).status, 201);
    assert.equal((await api('/transactions', { method: 'POST', token: owner, body: { txHash: `0x${'1'.repeat(64)}`, action: 'claim' } })).status, 400);
  });
  it('indexes payroll events and serves them, validating input', async () => {
    const { syncEvents } = await import('../src/services/events.service.js');
    await syncEvents();
    const runs = await api('/companies/1/runs');
    assert.equal(runs.status, 200);
    assert.ok(Array.isArray(runs.body));
    const pays = await api(`/companies/1/payments?employee=${funder.address}`);
    assert.equal(pays.status, 200);
    assert.ok(Array.isArray(pays.body));
    assert.equal((await api('/companies/abc/runs')).status, 400);
    assert.equal((await api('/companies/1/payments?employee=nope')).status, 400);
  });
});
