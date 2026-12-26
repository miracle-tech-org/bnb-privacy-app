# BNB Privacy: confidential payroll on BNB Chain

**Pay your team on-chain. Keep every salary private.**

BNB Privacy is a payroll app for BNB Chain where salaries and payments are encrypted with
[Zama's FHEVM](https://docs.zama.org/protocol). The smart contract adds, checks and pays encrypted numbers without
ever seeing them, and each person can decrypt only what is theirs.

Built for the **Zama track** of the [BNB Privacy Hackathon](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon).

> **Privacy promise:** salaries and payments are encrypted on-chain. Each employee sees only their own pay, the
> employer sees their own company, the auditor sees totals only, and the public sees no amounts at all.
> Details and known limits: [docs/privacy-model.md](docs/privacy-model.md).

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
| End-to-end tests | ✅ `e2e:payroll` 16/16, `e2e:transfer` 13/13, `e2e:network` 5/5, `e2e:decrypt` 5/5, with video |
| CI/CD | ✅ GitHub Actions: tests on every push, auto-deploy of `master` to the VPS |
| BSC testnet | ✅ Deployed and source-verified on BscScan (addresses below) |
| Live site | ✅ https://bnbprivacy.store, running on BSC testnet with the Zama relayer |

### Deployed contracts (BSC testnet)

| Contract | Address |
|---|---|
| ConfidentialToken (cUSD) | [`0xF77F0aB9C447663A9141fF64f738bcc5999E17F7`](https://testnet.bscscan.com/address/0xF77F0aB9C447663A9141fF64f738bcc5999E17F7#code) |
| ConfidentialPayroll | [`0xc6a824e1896C6c13FF2eA847AD894a0EfEdd010E`](https://testnet.bscscan.com/address/0xc6a824e1896C6c13FF2eA847AD894a0EfEdd010E#code) |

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

**See what's happening on the chain:** open http://localhost:3000/dashboards/explorer, a small built-in block explorer for
the local chain (BscScan can't see it). It lists the latest transactions, decodes every BNB Privacy call and event, and
opens any tx hash, address or block. Transaction toasts link to it. Amounts only ever show up as encrypted handles,
which is exactly what the public sees. On BSC testnet, the links go to testnet.bscscan.com instead.

**Try the full story:** as the employer, get free gas, create a company, get 10,000 test cUSD, authorize payroll,
add two employees, set an auditor, and click "Pay". Then switch MetaMask to an employee account (My pay) and to the
auditor account (Audit).

### Automated end-to-end tests (with video)

```bash
npm run e2e:payroll     # employer → 2 employees → auditor, 16 checks → e2e/videos/payroll-demo.webm
npm run e2e:transfer    # private transfers between two new wallets  → e2e/videos/transfer-demo.webm
npm run e2e:network     # wallet starts on Ethereum and rejects network prompts: connect, sign in, switch, use
npm run e2e:decrypt     # one permit per day: decrypt, reload (no new signature), wallet on another network
```

They inject a test wallet into a headless browser and sign everything for real (transactions, sign-in and
decryption permits), with brand-new wallets that start at 0. The test wallet is as strict as MetaMask: it starts on
Ethereum mainnet, must be asked to add and switch networks, refuses to sign for any other network, and (like
MetaMask) briefly answers "not authorized" (4100) right after a connect or network switch. Set `APP_URL` if the app runs on another port.

### Other commands

```bash
npm run contracts:test            # 22 contract tests (Zama mock)
npm test --prefix server          # API tests
npm run lint --prefix client
npm run build                     # compile contracts, sync ABIs, build the web app
```

## Deploy to BSC testnet

The full checklist is in **[docs/deploy-bsc-testnet.md](docs/deploy-bsc-testnet.md)**. New to wallets? Start with the easy **[testnet keys guide](docs/testnet-keys-guide.md)**. In short:

```bash
cd contracts
npx hardhat keystore set BSC_TESTNET_RPC_URL
npx hardhat keystore set BSC_TESTNET_PRIVATE_KEY   # a testnet-only key with ~0.05 tBNB
cd ..
npm run contracts:deploy:testnet                   # deploy + sync addresses into client and server
```

Then set `VITE_CHAIN_ID=97` (client) and `CHAIN_ID=97` plus a faucet key (server), and run `npm run e2e:bsc` to
check the same 16-step demo against the real network.

## Server and CI/CD

GitHub Actions tests every push and pull request. Pushes to `master` that pass are deployed to the VPS
(nginx + pm2 + MongoDB). The setup and the one-time GitHub steps are in
**[docs/server-and-ci-cd.md](docs/server-and-ci-cd.md)**.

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

More: [docs/architecture.md](docs/architecture.md).

## Project structure

```
├── contracts/                      Solidity + Zama FHEVM (Hardhat 3)
│   ├── contracts/
│   │   ├── ConfidentialToken.sol   confidential cUSD: encrypted balances, transfers, time-limited operators
│   │   └── ConfidentialPayroll.sol companies, encrypted salaries, payslips and totals, batch payroll
│   ├── test/                       22 tests on the Zama mock (incl. FHE gas / HCU measurement)
│   └── ignition/modules/           deployment (local, BSC testnet, BSC mainnet)
│
├── client/                         React 19 + Vite + Tailwind 4 (Tailux template) + RainbowKit/wagmi + Zama SDK
│   └── src/
│       ├── app/pages/              dashboards (home, wallet, explorer), payroll (employer, my-pay, audit), settings, Auth (wallet sign-in)
│       ├── app/router/             public, protected (AuthGuard) and ghost (/login) routes
│       ├── app/contexts/           auth (SIWE), decrypt (in-memory clear values), tx (toasts), theme, locale, sidebar
│       ├── app/layouts/            Sideblock and Main layouts: menu, search, activity, wallet profile menu
│       ├── components/ui/          Tailux UI kit (Card, Button, Table, Input, Badge, Timeline...)
│       ├── components/shared/      Tailux shared parts: react-table DataTable, modals, CollapsibleSearch
│       ├── components/web3/        Secret, RevealButton, NetworkBanner, CopyAddress, TxHash, SoftAlert
│       ├── lib/                    fhevm.js (encrypt/decrypt), wallet.js, api.js, format.js, errors.js
│       ├── configs/                theme, env, chains, wagmi, contracts (addresses from deployments.json)
│       └── contracts/              ABIs + deployments.json, written by `npm run sync-abi`
│
├── server/                         Express 5 + MongoDB: never sees an amount
│   └── src/
│       ├── controllers/            auth (SIWE), users, transactions, companies (labels), events, faucet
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
| **Server** | Sign-in, profiles, employer's private labels, tx-hash activity log, public payroll event index, gas faucet | See, store or log amounts |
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

## Submission checklist

Step-by-step guide with ready-to-paste text for the HackQuest form: **[HACKQUEST-SUBMISSION.md](HACKQUEST-SUBMISSION.md)**.

- [x] Contracts, frontend and backend code
- [x] Docs: [privacy model](docs/privacy-model.md), [architecture](docs/architecture.md)
- [x] End-to-end demo videos (local chain)
- [x] BSC testnet deployment ([checklist](docs/deploy-bsc-testnet.md))
- [x] Live web demo: https://bnbprivacy.store
- [ ] 3-minute video pitch ([script](docs/pitch-script.md))
- [ ] X thread ([draft](docs/x-thread.md))

## Resources

- Zama Protocol docs: https://docs.zama.org/protocol
- BNB Chain docs: https://docs.bnbchain.org
- Hackathon guide: [BNB-Privacy-Hackathon.md](BNB-Privacy-Hackathon.md)
