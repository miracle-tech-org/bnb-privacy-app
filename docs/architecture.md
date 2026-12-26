# BNB Privacy architecture

```
 Browser (React + Vite)                         BNB Chain (BSC testnet / mainnet)
 ┌──────────────────────────────┐               ┌──────────────────────────────────┐
 │ RainbowKit wallet + SIWE     │  tx (handle + │ ConfidentialPayroll              │
 │ Zama SDK: encrypt, decrypt   │──── proof) ──▶│   companies, staff, euint64      │
 │ Clear values live ONLY here  │               │   salaries, payslips, totals     │
 └───────┬──────────────▲───────┘               │        │ transferFrom (operator)  │
         │ hashes,      │ decrypt               │        ▼                         │
         │ labels       │ (signed permit)       │ ConfidentialToken (cUSD)         │
         ▼              │                       │   euint64 balances, transfers    │
 ┌───────────────┐  ┌───┴──────────────────┐    └──────────────┬───────────────────┘
 │ Express API   │  │ Zama relayer + KMS   │◀── checks ACL ────┘
 │ + MongoDB     │  │ (threshold decrypt)  │
 │ no amounts    │  └──────────────────────┘
 └───────────────┘
```

## Contracts (`contracts/`)

**`ConfidentialToken.sol`** is a confidential ERC-20-style token, cUSD, with 6 decimals.

- `balanceOf` returns an encrypted handle. Only the holder may decrypt it.
- `transfer(to, encryptedAmount, proof)` takes an amount encrypted in the browser.
- `setOperator(operator, until)` lets another contract move your tokens until a given time.
- `transferFrom(from, to, euint64)` is for operators, and the caller must be allowed to use the amount.
- When the balance is too low it sends 0 instead of reverting, so nothing leaks.
- `claim()` gives 10,000 test cUSD once a day (testnet only, for demos).

**`ConfidentialPayroll.sol`** holds the payroll for many companies.

- `createCompany(name)`, `setAuditor(companyId, auditor)`
- `addEmployee`, `updateSalary` (salary encrypted in the browser), `removeEmployee`
- `runPayroll(companyId, from, to)` pays a batch of employees: for each one it calls `token.transferFrom(owner,
  employee, salary)`, saves the amount actually sent as the payslip, and adds it to the encrypted "total paid".
- Views for every role: `companiesOwnedBy`, `companiesEmploying`, `companiesAudited`, `getCompany`, `getEmployee`,
  `getTotals`, `getStaff`.

Tests: `contracts/test/*.ts`, 22 tests on the Zama mock, including an HCU (FHE gas) measurement that sets the batch
size: about 690k HCU per employee, so 10 per transaction stays well under the 20M per-transaction limit.

Deployment uses Hardhat Ignition (`ignition/modules/ConfidentialPayroll.ts`). After a deploy, `npm run sync-abi`
copies the ABIs and addresses into the client and the server, so there are no addresses to paste by hand.

## Client (`client/`)

The UI is built on the Tailux React template: its router (public, protected and ghost routes with `AuthGuard`/`GhostGuard`), Sideblock and Main layouts, search, notifications, settings pages, UI kit and react-table tables. Light and dark themes, and the layout, are switchable under Settings → Appearance.
Paths below are under `client/src/`; imports are absolute from `src` (`jsconfig.json`).

| Path | What it does |
|---|---|
| `app/pages/dashboards/home/` | `/dashboards/home`, public: welcome, live stats (companies, block, API status), roles, who-sees-what table, how it works |
| `app/pages/dashboards/wallet/` | `/dashboards/wallet`: private cUSD balance, send money, gas faucet, activity table |
| `app/pages/dashboards/explorer/` | `/dashboards/explorer`, public: block explorer for the local chain (decoded calls and events, encrypted handles) |
| `app/pages/payroll/employer/` | `/payroll/employer`: create company, stats, employees table (add in a modal, edit salary, remove), setup checklist, run payroll in batches, auditor, history |
| `app/pages/payroll/my-pay/` | `/payroll/my-pay`: own salary, last payslip, payments, wallet balance |
| `app/pages/payroll/audit/` | `/payroll/audit`: totals for audited companies, plus the live "try to decrypt a salary" refusal |
| `app/pages/Auth/` | `/login`: connect a wallet, then sign in (SIWE). Protected pages redirect here and back |
| `app/pages/settings/` | `/settings/general` (display name, wallet, contracts) and `/settings/appearance` (theme, layout) |
| `middleware/` | `AuthGuard` (signed-in wallet, contracts deployed) and `GhostGuard` (login page) |
| `lib/fhevm.js` | Zama SDK: encrypt a `uint64`, one decryption permit per wallet per day for both contracts (kept in the browser across reloads), decrypt many values at once |
| `app/contexts/auth/` | Sign-in with Ethereum, with one session per wallet |
| `app/contexts/decrypt/` | Decrypted values in memory, cleared when the account changes. One request at a time, each with a time limit; shows the stage (wallet signature / decrypting). Decrypts new values automatically once a permit exists |
| `lib/wallet.js` | Network switching that waits for the wallet to settle, and a retry for MetaMask's short "not authorized" (4100) window after a connect or switch |
| `app/contexts/tx/` | Every transaction gets a toast in the template's Toaster (confirm → waiting → done or a readable error), a server log entry and a data refresh |
| `components/web3/` | `Secret` (encrypted value with a lock, or the clear value once decrypted), `RevealButton` and `DecryptNotice`, `NetworkBanner` (wrong network), `CopyAddress`, `TxHash`, `SoftAlert` |
| `hooks/useWalletPrompts.js` | Asks a newly connected wallet to sign in, then to switch network, once per account |
| `components/template/` | Template parts adapted to a wallet: `WalletProfile` (header profile menu), `Notifications` (your on-chain activity) |

On a local chain (`VITE_CHAIN_ID=31337`) the SDK runs in cleartext mock mode against the Hardhat node. On BSC
testnet it uses Zama's relayer, with key verification on Sepolia.

## Server (`server/`)

Express 5 + MongoDB. It is deliberately boring: it never handles amounts.

| Route | Auth | Purpose |
|---|---|---|
| `GET /api/health` | | Status, chain, payroll address |
| `GET /api/auth/nonce`, `POST /api/auth/verify`, `GET /api/auth/me` | | SIWE sign-in. Checks domain, chain and a one-time nonce, then returns an HMAC session token (24h) |
| `GET/PUT /api/users/...` | PUT | Profile |
| `GET/POST /api/transactions` | POST | Activity log. The server checks on-chain that the signed-in wallet sent the transaction |
| `GET/PUT /api/companies/:id/labels` | ✓ | Employer's private names for employee addresses. The server checks on-chain that the caller owns the company |
| `GET /api/companies/:id/runs`, `/payments?employee=` | | Payroll runs and payslips (dates and tx hashes, never amounts). A server-side indexer copies these public events from the chain into MongoDB, because free BSC testnet RPCs refuse or cap `eth_getLogs` |
| `GET/POST /api/faucet` | | Sends a little gas to new wallets (test chains only, with per-wallet, per-IP and daily limits) |

## A payroll run, step by step

1. The employer types "3000" for Bob. The browser encrypts it with Zama's public key and gets `{handle, proof}`.
2. `addEmployee(companyId, bob, handle, proof)`. The contract verifies the proof, stores the salary, allows the
   employer and Bob to decrypt it, and adds it to the encrypted payroll total.
3. On payday the employer calls `runPayroll(companyId, 0, n)`. For each employee the contract lets the token read
   the salary for this transaction only. The token moves the salary between encrypted balances if the treasury
   covers it, otherwise 0, computed with `FHE.select` so nobody learns which.
4. Bob opens "My pay" and signs a free permit. The browser asks Zama's KMS to decrypt his salary handle. The KMS
   checks the ACL, and Bob sees 3,000 cUSD. Carol doing the same for Bob's handle is refused.
