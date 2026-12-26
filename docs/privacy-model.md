# BNB Privacy privacy model

This page answers the two questions the Zama track judges ask: **what is encrypted, and who can decrypt it?**
It also lists what is *not* private, because no system hides everything and we'd rather say so up front.

## The promise, in one sentence

> Salaries and payments are encrypted on-chain. Each employee can see only their own pay, the employer can see
> their own company, the auditor can see totals only, and the public sees no amounts at all.

## How it works

BNB Privacy uses Zama's FHEVM (fully homomorphic encryption). Amounts are stored on-chain as encrypted handles
(`euint64`). The contracts add, compare and move these numbers **without decrypting them**.

Who may decrypt a value is decided by Zama's on-chain **access control list (ACL)**. A contract grants access
per value with `FHE.allow(value, address)`. To read a value, a wallet signs a decryption permit (EIP-712, free,
no transaction). Zama's key management network checks the ACL before it releases anything, and the result is
re-encrypted to a key that only exists in that user's browser.

So the rules are enforced by the contract and Zama's network, **not by our website or our server**. A modified
frontend, or someone calling the contract directly, gets the same answer.

You can see this live: on the Auditor page, the button "Try to decrypt one salary anyway" asks Zama to decrypt a
salary the auditor is not allowed to see. The request is refused.

## What is encrypted

| Data | Type | Who can decrypt | Where access is granted |
|---|---|---|---|
| Employee salary | `euint64` | Employer, that employee | `ConfidentialPayroll._setSalary`: `FHE.allow(salary, owner)`, `FHE.allow(salary, employee)` |
| Last payslip (amount actually paid) | `euint64` | Employer, that employee | `ConfidentialToken._transfer` allows `sent` to sender and receiver |
| Company payroll total (sum of salaries) | `euint64` | Employer, auditor | `ConfidentialPayroll._shareTotal` |
| Company total paid so far | `euint64` | Employer, auditor | `ConfidentialPayroll._shareTotal` |
| cUSD token balance | `euint64` | The holder only | `ConfidentialToken._setBalance`: `FHE.allow(value, account)` |
| Amount of a private transfer | `euint64` | Sender and receiver | `ConfidentialToken._transfer` |

Every encrypted value is also allowed to the contract that stores it (`FHE.allowThis`), so it can keep computing
on it. When the payroll contract pays someone, it lets the token read the salary **for that transaction only**
(`FHE.allowTransient`).

### Who sees what

| | Employer | Employee | Auditor | Public |
|---|---|---|---|---|
| Each salary | ✓ | own only | ✗ | ✗ |
| Each payslip | ✓ | own only | ✗ | ✗ |
| Payroll total, total paid | ✓ | ✗ | ✓ | ✗ |
| Token balance | own only | own only | own only | ✗ |
| Company name, owner, auditor, employee addresses, run dates | ✓ | ✓ | ✓ | ✓ |

## Design choices that protect privacy

- **Encrypt in the browser.** A salary is encrypted on the employer's device before it is sent. Only the
  ciphertext handle and a zero-knowledge input proof go on-chain. The proof binds the ciphertext to the employer's
  address and the payroll contract, so nobody can replay it elsewhere.
- **No revert on low balance.** If the treasury can't cover a salary, the token sends 0 instead of reverting
  (`FHE.select`). A revert would tell everyone that "salary > balance", which leaks information about both.
- **Auditor sees totals, not people.** Totals are kept as separate encrypted sums, so the auditor never needs
  access to any individual salary.
- **Scoped token permission.** The employer authorizes the payroll contract as an *operator* with an expiry date
  (one year by default), not with an unlimited allowance. The token also checks that the caller is allowed to use
  the encrypted amount it passes in (`FHE.isSenderAllowed`), so an operator can't move a value it can't read.
- **Decrypted values never leave the browser.** Clear values are kept in memory only, cleared when the wallet
  changes, and never sent to our server.
- **One permit a day, kept in the browser.** The decryption permit (EIP-712 signature) and the throwaway key pair
  it names are saved in this browser's localStorage until the permit expires (24 hours), so a reload doesn't ask
  for another signature. It covers only BNB Privacy's two contracts, is never sent to our server, and is deleted on
  sign-out. Someone with access to the browser profile could use it to read that wallet's own values until it
  expires; nothing else (no funds, no other contracts, no other wallets' data).

## What our server (MongoDB) stores

| Stored | Why |
|---|---|
| Wallet addresses and optional display names | Profiles |
| Transaction hashes and an action name ("run-payroll") | Activity list in the UI. Only after checking on-chain that the signed-in wallet sent that transaction |
| Employer's private labels for employee addresses (name, role) | So the employer sees "Bob, Engineer" instead of `0x16Da…`. Only the company owner can read or write them, checked on-chain |
| Sign-in nonces (deleted after 10 minutes) | Wallet sign-in (SIWE) |

**The server never sees a salary, a balance or any decrypted value.** A full database leak exposes addresses,
labels and transaction hashes, and no amounts.

## What is NOT private (known limits)

We think being honest here matters more than looking perfect.

1. **Who works where is public.** Employee addresses are stored in the contract (`getStaff`) and appear in events.
   Hiding the membership itself would need a different design (for example stealth addresses).
2. **Timing is public.** Anyone can see when payroll runs, when a salary changes (`SalaryUpdated`) and who was paid
   in each run (`EmployeePaid`). They can't see the amounts.
3. **Access is permanent per value.** Zama's ACL can't revoke a grant. A removed employee can still decrypt the
   *old* salary handles they were given; a removed auditor keeps access to the totals as they were at the time.
   New values after the change are not shared with them.
4. **Short treasury = silent 0.** Because nothing reverts, an underfunded run pays 0 to the people it can't cover.
   The employer (and the auditor) see it by comparing "Total paid" with the payroll total. This is the price of
   not leaking balances.
5. **The employer sees every salary in their company.** That's how payroll works in real life too.
6. **Employee labels are stored in clear on our server.** They are notes, not amounts, and are only returned to the
   company owner. Leave them empty if you don't want them stored.
7. **Network metadata.** Your RPC provider, our API and the gas faucet see your IP address and wallet address,
   like any dApp.
8. **Up to 100 employees per company**, paid in batches of 10 per transaction (Zama limits how much encrypted work
   fits in one transaction; we measured about 690k HCU per employee).

## Threats we considered

| Threat | What happens |
|---|---|
| Someone reads the chain or BscScan | Sees addresses, timing and ciphertext handles. No amounts |
| Co-worker wants to see another salary | Can't decrypt: not on the ACL. The UI doesn't hide it, the protocol refuses |
| Auditor wants an individual salary | Refused by Zama's ACL (demonstrated in the app) |
| Our database or server is hacked | No amounts are stored. Attacker gets addresses, labels and tx hashes |
| Fake sign-in to read someone's labels | Sign-in needs a wallet signature (SIWE) with a one-time nonce, and the server checks company ownership on-chain |
| Someone posts a fake transaction to our activity log | Rejected: the server reads the transaction from the chain and checks the sender |
| Replaying an encrypted salary in another contract | The input proof is bound to the contract and sender address, so it fails |
| Payroll contract drains the employer | It can only move what a salary handle says, only for the owner's own company, and only while the operator approval is valid |
| A balance check that leaks via revert | No such check: low balance sends 0 |
