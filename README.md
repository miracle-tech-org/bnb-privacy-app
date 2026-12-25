# BNB Privacy: confidential payroll on BNB Chain

**Pay your team on-chain. Keep every salary private.**

PayVeil is a payroll app for BNB Chain where salaries and payments are encrypted with
[Zama's FHEVM](https://docs.zama.org/protocol). The smart contract adds, checks and pays encrypted numbers without
ever seeing them, and each person can decrypt only what is theirs.

Built for the **Zama track** of the [BNB Privacy Hackathon](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon).

> **Privacy promise:** salaries and payments are encrypted on-chain. Each employee sees only their own pay, the
> employer sees their own company, the auditor sees totals only, and the public sees no amounts at all.

| | Employer | Employee | Auditor | Public |
|---|---|---|---|---|
| Each salary and payslip | ✓ | own only | ✗ | ✗ |
| Payroll total, total paid | ✓ | ✗ | ✓ | ✗ |
| Token balance | own only | own only | own only | ✗ |
| Who is employed, run dates | ✓ | ✓ | ✓ | ✓ |

---

## What you can do

- **Employers:**
  - create a company
  - fund a confidential cUSD treasury
  - authorize the payroll contract (time-limited)
  - add employees with salaries encrypted in the browser
  - pay everyone in one click, in batches of 10 per transaction
  - set an auditor
  - see the payroll history
- **Employees:** see their own salary, last payslip, payment history and balance. Nobody else on the team can.
- **Auditors:** verify the payroll total and the total paid, without seeing any individual salary. The app even has
  a "try to decrypt a salary anyway" button that shows Zama's network refusing.
- **Anyone:** send cUSD privately. The amount is encrypted, and only the sender and receiver can read it.
- **New users with 0 gas:** a built-in faucet sends a little tBNB, so a brand-new wallet can start right away.

## Status

| | |
|---|---|
| Contracts | ✅ `ConfidentialToken` + `ConfidentialPayroll`, 22 tests passing on the Zama mock |
| Web app + API | ✅ All four roles working end to end on the local chain |
| End-to-end tests | ✅ `e2e:payroll` 16/16 and `e2e:transfer` 13/13, with video |
| BSC testnet | ⏳ Ready to deploy with one command, waiting for tBNB |
| Live demo | ⏳ After the testnet deploy |

### Deployed contracts (BSC testnet)

| Contract | Address |
|---|---|
| ConfidentialToken (cUSD) | _after deploy_ |
| ConfidentialPayroll | _after deploy_ |

---

## Run it locally (5 minutes, no tokens needed)

**Requirements:** Node.js 22+ and MongoDB running on `127.0.0.1:27017` (or an Atlas URL in `server/.env`).
The local chain gives free test coins, and Zama encryption runs in mock mode. The env files in the repo are already
set for this (chain 31337).

```bash
npm run install:all

npm run chain                     # terminal 1: local chain on :8545 (keep it running)
npm run contracts:deploy:local    # terminal 2: deploys both contracts, syncs ABIs + addresses to client and server
npm run dev                       # terminal 2: API on :5000 + web app on :3000
```

Open http://localhost:3000 and connect a wallet. To use MetaMask, add the network `http://127.0.0.1:8545`
(chain ID 31337). After restarting the chain, deploy again. If MetaMask gets stuck on old transactions, use
"Clear activity tab data" in its settings.

**Try the full story:** as the employer, get free gas, create a company, get 10,000 test cUSD, authorize payroll,
add two employees, set an auditor, and click "Pay". Then switch MetaMask to an employee account (My pay) and to the
auditor account (Audit).

### Automated end-to-end tests (with video)

```bash
npm run e2e:payroll
npm run e2e:transfer
```

They inject a test wallet into a headless browser and sign everything for real (transactions, sign-in and
decryption permits), with brand-new wallets that start at 0. Set `APP_URL` if the app runs on another port.

### Other commands

```bash
npm run contracts:test            # 22 contract tests (Zama mock)
npm test --prefix server          # API tests
npm run lint --prefix client
npm run build                     # compile contracts, sync ABIs, build the web app
```

## Deploy to BSC testnet

In short:

```bash
cd contracts
npx hardhat keystore set BSC_TESTNET_RPC_URL
npx hardhat keystore set BSC_TESTNET_PRIVATE_KEY   # a testnet-only key with ~0.05 tBNB
cd ..
npm run contracts:deploy:testnet                   # deploy + sync addresses into client and server
```

Then set `VITE_CHAIN_ID=97` (client) and `CHAIN_ID=97` plus a faucet key (server), and run `npm run e2e:bsc` to
check the same 16-step demo against the real network.

---

## How it works

1. **Encrypt in the browser.** The employer types a salary. The Zama SDK encrypts it on their device and produces
   a proof. Only `{ciphertext handle, proof}` is sent on-chain.
2. **Compute on encrypted data.** `ConfidentialPayroll` stores salaries as `euint64`, keeps encrypted totals, and on
   payday calls `ConfidentialToken.transferFrom` to move encrypted amounts. If the treasury is short, 0 is sent
   instead of reverting, so nothing leaks.
3. **Grant decryption, not data.** For each value the contract calls `FHE.allow(value, who)`: the employer and that
   employee for a salary, the employer and the auditor for totals. To read a value, a wallet signs a free permit.
   Zama's KMS checks the on-chain ACL and re-encrypts the result for that browser only.

## Project structure

```
├── contracts/                      Solidity + Zama FHEVM (Hardhat 3)
│   ├── contracts/
│   │   ├── ConfidentialToken.sol   confidential cUSD: encrypted balances, transfers, time-limited operators
│   │   └── ConfidentialPayroll.sol companies, encrypted salaries, payslips and totals, batch payroll
│   ├── test/                       22 tests on the Zama mock (incl. FHE gas / HCU measurement)
│   └── ignition/modules/           deployment (local, BSC testnet, BSC mainnet)
│
├── client/                         React 19 + Vite + RainbowKit/wagmi + Zama SDK
│   └── src/
│       ├── pages/                  Home, Employer, Employee, Auditor, Wallet
│       ├── providers/              Auth (SIWE), Decrypt (in-memory clear values), Tx (toasts + refresh)
│       ├── components/             ui (Secret, Stat, Card...), GasPanel, TokenPanel, Layout
│       ├── lib/                    fhevm.js (encrypt/decrypt), api.js, format.js, errors.js
│       ├── config/                 env, chains, wagmi, contracts (addresses from deployments.json)
│       └── contracts/              ABIs + deployments.json, written by `npm run sync-abi`
│
├── server/                         Express 5 + MongoDB: never sees an amount
│   └── src/
│       ├── controllers/            auth (SIWE), users, transactions, companies (labels), faucet
│       ├── models/                 User, TxRecord, EmployeeLabel, AuthNonce, FaucetClaim
│       ├── services/               chain client, payroll reads, gas faucet
│       └── middleware/             auth (session token), errors
│
├── e2e/                            Playwright demos with video (payroll, transfer)
├── scripts/sync-abi.mjs            copies ABIs + deployed addresses into client and server
└── docs/                           privacy model, architecture, testnet checklist, pitch, X thread
```

### Who does what

| Layer | Responsibility | Never does |
|---|---|---|
| **Contracts** | Hold and compute on encrypted values; decide who may decrypt (`FHE.allow`) | Reveal an amount |
| **Client** | Encrypts input in the browser, sends transactions, decrypts what the wallet is allowed to see | Send clear values anywhere |
| **Server** | Sign-in, profiles, employer's private labels, tx-hash activity log, gas faucet | See, store or log amounts |
| **MongoDB** | Public or non-financial data only | Hold anything the contracts keep encrypted |

## Configuration notes

- **Wallets:** RainbowKit. For mobile wallets and QR codes, set `VITE_WALLETCONNECT_PROJECT_ID` (free at
  [cloud.reown.com](https://cloud.reown.com)). Without it, browser-extension wallets are offered.
- **Sign-in:** after connecting, the wallet signs a SIWE message (free). `CLIENT_ORIGIN` in `server/.env` must list
  the web app's origin(s): it is used for CORS and for the sign-in domain check. Set `SESSION_SECRET` in production.
- **Gas faucet:** set `FAUCET_PRIVATE_KEY` in `server/.env` to a wallet used only for this. It runs only on test
  chains, with limits per wallet, per IP (`FAUCET_COOLDOWN_HOURS`), per day (`FAUCET_DAILY_CAP`), and only for
  balances below `FAUCET_MIN_BALANCE`. Behind a proxy, set `TRUST_PROXY=1`.
- **Addresses:** never pasted by hand. `npm run sync-abi` writes them for every chain you deployed to. The
  `VITE_TOKEN_ADDRESS` / `VITE_PAYROLL_ADDRESS` / `PAYROLL_ADDRESS` env vars only override that.

## Resources

- Zama Protocol docs: https://docs.zama.org/protocol
- BNB Chain docs: https://docs.bnbchain.org
