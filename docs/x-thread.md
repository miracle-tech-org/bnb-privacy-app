# X thread draft

Post as one thread. Attach the payroll demo video (or a 30-second cut) to tweet 1, and screenshots to 4, 5 and 6.
Fill in the links before posting.

---

**1/**
Payroll on a public blockchain has one huge problem: everyone can see every salary.

We built BNB Privacy, confidential payroll on @BNBCHAIN using @zama_fhe's FHE. Salaries and payments stay encrypted
on-chain, and the contract still pays everyone.

Built for #BNBPrivacyHackathon 🧵

**2/**
How? Fully homomorphic encryption.

The contract adds, compares and moves encrypted numbers without ever decrypting them. Salaries are encrypted in the
employer's browser before they touch the chain.

**3/**
Who sees what:

👔 Employer: every salary in their company
👤 Employee: only their own pay
🔎 Auditor: totals only, never individuals
🌍 Public: no amounts at all

These rules are enforced on-chain by Zama's access control, not by our website.

**4/**
Employer flow:
• create a company
• add people with encrypted salaries
• authorize the payroll contract (time-limited)
• payday = one click, batches of 10 per transaction

[screenshot: employer dashboard]

**5/**
The auditor can confirm "7,500 cUSD went out" without learning who earns what.

If the auditor tries to decrypt one salary anyway, Zama's network refuses. We put that button in the app so you can
try it.

[screenshot: refused]

**6/**
Small detail we're proud of: if the treasury is short, the token sends 0 instead of reverting.

A revert would leak "salary > balance". With FHE, the contract picks the result without anyone learning which
branch ran.

**7/**
Stack:
• Solidity + Zama FHEVM (Hardhat 3, 22 tests)
• React + RainbowKit + Zama SDK
• Express + MongoDB, which never sees an amount
• End-to-end test that runs the full 4-role demo and records it

**8/**
Try it on BSC testnet: https://bnbprivacy.store
Code: https://github.com/miracle-tech-org/bnb-privacy-hackathon
Video: [link]

Next: wrap real stablecoins into confidential tokens and go to BNB mainnet.

Feedback welcome 🙏
