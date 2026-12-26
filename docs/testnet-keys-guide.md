# Getting ready for BSC testnet: wallets, keys and test BNB

This guide walks you through everything you need before the BNB Privacy contracts can go live on
**BNB Smart Chain testnet** (chain ID 97). You do not need to write any code. At the end you will
have a short list of values to send so the deploy can be done for you.

It takes about 20–30 minutes. Most of that time is waiting for faucets.

---

## What you will collect

| # | What | Needed? | What it is for |
|---|---|---|---|
| 1 | **Deployer wallet** private key + about **0.1 tBNB** | Required | Pays the gas to put the two contracts on the chain. Used once. |
| 2 | **Gas faucet wallet** private key + about **0.3 tBNB** | Required | The website gives each new user a little tBNB from this wallet so they can try the app. |
| 3 | **Etherscan API key** | Optional (recommended) | Shows the contract source code on BscScan with a green "verified" tick. Judges like this. |
| 4 | **WalletConnect (Reown) project ID** | Optional | Lets people connect with a phone wallet (scan a QR code). Desktop MetaMask works without it. |

You do **not** need an RPC key. The app uses BNB Chain's free public endpoint.

> **tBNB** is "test BNB". It has no real value and you cannot buy it. You get it for free from a
> "faucet" website.

---

## Before you start: one safety rule

**Make brand new wallets for this project. Never use a wallet that has real money in it.**

A private key gives full control of its wallet. You are going to share these two keys, so they must
belong to wallets that only ever hold free test BNB. If a test key leaks, you lose nothing.

- Never share your **Secret Recovery Phrase** (the 12 words). Only the private key of one account is needed.
- Never send real BNB to these two wallets (with one small exception explained in Step 3).

---

## Step 1: Install MetaMask

Skip this if you already have it.

1. Go to **https://metamask.io/download** and install the browser extension (Chrome, Brave, Firefox or Edge).
2. Click **Create a new wallet**, pick a password, and write down the 12-word recovery phrase on paper.
3. Pin the MetaMask fox icon to your browser toolbar so it is easy to find.

---

## Step 2: Create the two project wallets

Inside MetaMask you can have many accounts. We will make two new ones.

1. Open MetaMask and click the account name at the top.
2. Click **Add account or hardware wallet** → **Add a new account**.
3. Name it **`BNB Privacy Deployer`** and click **Add account**.
4. Do it again and name the second one **`BNB Privacy Faucet`**.

Now copy each address (it starts with `0x…`) into a note. You will need them for the faucet.

> Click the account name, then the **copy** icon next to the address.

---

## Step 3: Get free test BNB (tBNB)

Faucets change their rules often, so try them in this order and use the first one that works.
Do this for **both** addresses. Aim for at least **0.1 tBNB** in the Deployer and **0.3 tBNB** in the
Faucet wallet. You may need to come back after 12–24 hours to top up, because each faucet only gives a
little at a time.

### Option A: Official BNB Chain faucet

1. Go to **https://www.bnbchain.org/en/testnet-faucet**
2. Paste your address, choose **BNB**, and click **Send**.

Sometimes this faucet asks that the address holds a tiny amount of **real** BNB on BNB mainnet (around
0.002 BNB, a few cents) to block bots. If you see that message, either send 0.002 real BNB to that
address, or use option B or C instead.

### Option B: QuickNode faucet

1. Go to **https://faucet.quicknode.com/bnb/testnet**
2. Connect MetaMask or paste your address, then click to claim.
3. You can claim again every 12 hours.

### Option C: Chainstack faucet

1. Go to **https://chainstack.com/bnb-faucet/**
2. Follow the steps on the page (it may ask you to make a free Chainstack account).

### Option D: BNB Chain Discord

1. Join the BNB Chain Discord (link on **https://www.bnbchain.org**), find the faucet channel and follow
   the bot's instructions.
2. Note: the bot will not send more if your wallet already has more than 1 tBNB.

### Check that it arrived

1. In MetaMask, open the network menu (top left) and turn on **Show test networks**.
2. If **BNB Smart Chain Testnet** is not listed, open **https://chainlist.org/chain/97**, tick
   "Include Testnets", and click **Add to MetaMask**.
3. Select that network. Your balance shows in tBNB.

You can also paste an address into **https://testnet.bscscan.com** to see its balance and history.

> **Tip:** if one wallet gets plenty, you can move tBNB to the other from inside MetaMask with **Send**.

---

## Step 4: Export the two private keys

Do this only for the **Deployer** and **Faucet** accounts.

1. In MetaMask, click the account name, then the **three dots ⋮** next to the account.
2. Click **Account details** → **Show private key** (in some versions: **Private keys**).
3. Type your MetaMask password and hold the button to reveal it.
4. Copy the key. It is 64 letters and numbers (sometimes with `0x` in front).

Keep each key next to its name in your note, for example:

```
Deployer:  0x....
Faucet:    0x....
```

---

## Step 5 (optional, recommended): Etherscan API key

This lets the deploy publish the contract source code on BscScan so anyone can read and check it.
Since 2025, one free **Etherscan** key works for BscScan too.

1. Go to **https://etherscan.io/register** and create a free account. Confirm your email.
2. Sign in, then open **https://etherscan.io/apidashboard**.
3. Click **Add**, name it `BNB Privacy`, and click **Create**.
4. Copy the **API Key Token** (about 34 letters and numbers).

---

## Step 6 (optional): WalletConnect project ID

Only needed if you want phone wallets to connect by QR code.

1. Go to **https://cloud.reown.com** and sign up for free (Reown is the new name of WalletConnect).
2. Click **Create project**, give it the name `BNB Privacy`, and pick **AppKit** if asked.
3. In the project settings, add your domain **`bnbprivacy.store`** to the allowed domains.
4. Copy the **Project ID** (32 letters and numbers).

---

## Step 7: Your final checklist

Before the next chat, make sure you have:

- [ ] Deployer private key, wallet holds **≥ 0.1 tBNB**
- [ ] Faucet private key, wallet holds **≥ 0.3 tBNB**
- [ ] Etherscan API key *(optional)*
- [ ] WalletConnect project ID *(optional)*

Then send them in this format:

```
DEPLOYER_KEY=0x...
FAUCET_KEY=0x...
ETHERSCAN_API_KEY=...
WALLETCONNECT_PROJECT_ID=...
```

---

## What happens after you send them

1. **Deploy:** the token and payroll contracts are deployed to BSC testnet with the Deployer key. The key
   is only used for that one command and is not saved in any file or in git.
2. **Verify:** if you sent the Etherscan key, the source code is published on BscScan.
3. **Connect the app:** the new contract addresses go into the app, and the Faucet key goes into the
   server's private settings file on `bnbprivacy.store` (never into git).
4. **Go live:** the site is rebuilt, and **https://bnbprivacy.store** stops showing "Contracts not found".
5. **Test:** the full employer → employee → auditor flow is run on the real testnet.
6. **README:** contract addresses and BscScan links are added for the judges.

---

## Quick answers

**How much does the deploy cost?** Only free tBNB. 0.1 tBNB is more than enough; the rest stays in the wallet.

**How many users can the faucet wallet support?** Each new user gets 0.005 tBNB, once per day at most.
So 0.3 tBNB covers about 60 users. You can top it up from a faucet at any time.

**What if the Faucet wallet runs out?** The app still works. New users just need to get tBNB from a
faucet themselves. Top it up and it starts giving again straight away.

**Is it safe to share these keys?** Yes, as long as these wallets are new and only ever hold test BNB.
After the hackathon you can simply stop using them.
