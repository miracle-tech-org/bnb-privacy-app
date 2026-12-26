# BNB Privacy: 3-minute pitch script

Target length: 2:50. Record the screen with the live app (or `e2e/videos/payroll-demo.webm` as a backup), and use
four browser profiles or MetaMask accounts: Alice (employer), Bob and Carol (employees), Dave (auditor).
Read the lines naturally. They're short on purpose.

---

### 0:00 to 0:20 · The problem (face or title slide)

> Companies want to pay people on-chain. It's fast, it's global, and it settles in seconds.
> But on a public blockchain, everyone sees everything. Pay your team in stablecoins, and every salary is public
> forever. Your co-workers, your competitors, anyone with BscScan.
> That's why almost nobody runs payroll on-chain.

### 0:20 to 0:35 · The solution

> BNB Privacy is confidential payroll on BNB Chain, built with Zama's fully homomorphic encryption.
> Salaries are encrypted, payments are encrypted, and the contract still does the math.
> Each person sees only what is theirs.

*Show the landing page, then scroll to the "Who can see what" table.*

### 0:35 to 1:25 · Employer demo (Alice)

> Alice runs a small company. She connects her wallet and signs in. That's free, no transaction.

*Create "Acme Labs". Setup checklist: get test cUSD, authorize payroll.*

> She funds her treasury and lets the payroll contract pay from it, for one year, like a standing order.

*Add Bob with 3,000, Carol with 4,500.*

> Now she adds Bob at 3,000 and Carol at 4,500. Watch the toast: the salary is encrypted **in her browser**.
> Only a ciphertext and a proof go on-chain.

*Set Dave as auditor. Click "Pay 2 employees".*

> Payday is one click. The contract moves encrypted amounts from her treasury to each employee.

*Click "Reveal amounts", sign once.*

> Alice signs one free permit, and her numbers decrypt locally: 7,500 per period, 7,500 paid, 2,500 left.

### 1:25 to 1:55 · Employee view (Bob)

*Switch to Bob, open "My pay", reveal.*

> Bob sees his salary, 3,000, his payslip, and his wallet balance.
> What he can't see is Carol's salary or the company total. That's not hidden by our website.
> The contract never gave him the right to decrypt it.

### 1:55 to 2:25 · Auditor view (Dave)

*Switch to Dave, open "Audit", reveal totals.*

> Dave is the auditor. He can confirm that 7,500 went out, without knowing who earns what.

*Click "Try to decrypt one salary anyway".*

> And if he tries to decrypt one salary anyway, Zama's network refuses. The access rules live on-chain.

### 2:25 to 2:40 · What the public sees

*Open the payroll transaction on BscScan (or the Wallet page's public view).*

> On the explorer, you see addresses and a timestamp. Every amount is a ciphertext handle.

### 2:40 to 2:55 · Why it's real, and next steps

> It's two contracts on BSC testnet, a React app and a small API that never touches amounts. There are 22 contract
> tests, and an end-to-end test that runs this exact demo.
> Next: wrap a real stablecoin like USDT into a confidential token, and go to BNB mainnet.
> BNB Privacy: payroll that's on-chain, and still private.

---

**Checklist before recording**
- [ ] Fresh wallets, so nothing old shows up
- [ ] Browser zoom 110% so text is readable
- [ ] Hide bookmarks and other tabs
- [ ] Contract addresses ready to show on BscScan
