# BNB Privacy Hackathon: The Full Guide

> Source: https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon
> I read the page on December 16, 2026. Some partner details were still marked "pending" or "provisional" back then, so check the page again before you submit.

---

## 1. What is this hackathon?

The BNB Privacy Hackathon is a one-month online event run by **BNB Chain** and listed on **HackQuest**. You build apps on BNB Chain that keep users' data private, such as payments, DeFi, wallets, token launches or AI agents.

Normally everything on a blockchain is public: who sent money, how much, and to whom. This hackathon asks you to change that. Every project has to show a real privacy benefit, not just say it has one.

The prizes don't come from one main pool. They're split into **9 partner tracks**, and each partner (Zama, NEAR, Nym and others) brings its own money, rules and judging criteria. You pick a track and build with that partner's technology.

**Quick facts**

| Item | Detail |
|---|---|
| Host | BNB Chain |
| Platform | HackQuest |
| Format | Online |
| Main language / stack | Solidity, plus each partner's SDK |
| Total cash prizes | **$65,000** |
| Extra support | **$120,000 in AWS credits** (not cash) |
| Number of tracks | 9 |
| Registered so far | 225+ people (as of Dec 16, 2026) |

---

## 2. Important dates

| What | When |
|---|---|
| Hackathon starts | **Dec 15, 2026, 12:00** |
| Registration closes | **Jan 15, 2027, 23:59** |
| Submission deadline | **Jan 15, 2027, 23:59** |
| Winners announced | **Jan 22, 2027, 23:59** |
| Zama office hours (live Q&A) | **Tue Dec 22, 2026, 10:00 UTC** (sign up: luma.com/zama-bnb-workshop) |

**About time zones:** the main schedule doesn't name a time zone. Only the Zama track does, and it says **23:59 UTC**. To be safe, submit at least a day early.

---

## 3. How it works, step by step

1. **Register** on the HackQuest page.
2. **Pick a track.** Read the partner's rules carefully, because each one is different.
3. **Build** a working, end-to-end project that clearly shows *what stays private* and *why it matters*.
4. **Submit** on HackQuest before the deadline.

### What every project must include

No matter which track you choose, your HackQuest submission needs these **four links**:

1. **Code repository** (for example GitHub)
2. **App website** (a live demo or landing page)
3. **A post on X (Twitter)** introducing your product
4. **A video pitch**

On top of that, you must meet the extra rules of your track (see section 5).

---

## 4. Prize money at a glance

| # | Track | Partner | Prize |
|---|---|---|---|
| 1 | Confidential Intents | NEAR Intents | $10,000 |
| 2 | Confidential Onchain Finance | Zama | $10,000 (paid in cUSDT) |
| 3 | Bringing ZEC to BNB Chain | Shielded Labs x NoirWallet | $10,000 |
| 4 | Onchain Privacy Made Easy | AnomaPay | $10,000 |
| 5 | Network Privacy for Wallets, Apps and Agents | Nym | $10,000 |
| 6 | Privacy-Powered Token Launches | Flap | $5,000 |
| 7 | Private Moves, Public Memes | Four.meme | $5,000 |
| 8 | Private Payments, Swaps, and Yield | Privacy Pools | $2,500 |
| 9 | Private Transactions on BNB Chain | Hinkal | $2,500 |
| | **Total** | | **$65,000** |

**How the money is split inside each track (where known):**

- **Zama:** up to 5 winners, planned as 3,500 / 2,500 / 2,000 / 1,000 / 1,000 cUSDT. Zama may change this depending on how good the entries are.
- **Four.meme:** 1st place $3,000, 2nd place $2,000.
- **Everyone else:** only the total is given. The split between winners was still "pending" when I checked.

**AWS credits:** $120,000 in AWS cloud credits is offered as builder support. Details about who gets them and how were "coming soon". More info: aws.amazon.com/startups/credits

**Fine print:** HackQuest only hosts the page. The partners and BNB Chain pick the winners and pay the prizes. If too few projects meet a partner's standard, that prize can change.

---

## 5. The tracks explained

### Track 1: NEAR Intents, Confidential Intents ($10,000)

**The idea:** NEAR "intents" let a user say *what* they want (for example "swap X for Y") and let others work out *how* to do it. Confidential intents keep those requests private.

**What to build:** pick one of three categories:
- Confidential **agents**
- Confidential **DeFi**
- Confidential **payments**

Confidential intents must be part of a **core** user flow, and you need to show why the privacy matters.

**How it's judged:**
- How original the idea is
- Real-world use and a clear target user
- How close it is to production quality

**Docs:** docs.near-intents.org

---

### Track 2: Zama, Confidential Onchain Finance ($10,000 in cUSDT)

**The idea:** Zama uses **FHE (Fully Homomorphic Encryption)**. With FHE, a smart contract can do math on encrypted numbers without ever decrypting them. So a balance or a bid can stay hidden while the contract still works correctly.

**What to build:** a finance app on **BNB Smart Chain testnet** using the Zama Protocol. Privacy must be *essential* to the app, not an add-on.

**Example ideas:**
- Confidential payroll or stablecoin payments
- Private wallet balances
- Tokenized assets
- Sealed-bid token sales
- Private prediction-market positions
- Payments for AI agents

**What to submit:**
- A working deployment on BSC testnet and a live web demo
- Smart contract code, frontend code and documentation
- A **3-minute** video pitch
- An X thread or article

**How it's judged:**
- Strength of the use case
- Privacy design: what stays encrypted, and who can decrypt it?
- Does it work end to end?
- User experience
- How ready it is for mainnet

**Deadline:** Jan 15, 2027, 23:59 UTC

**Useful resources:**
- Docs: docs.zama.org/protocol
- Templates: github.com/zama-ai/fhevm-foundry-template and github.com/zama-ai/fhevm-hardhat-template
- Zama SDK, OpenZeppelin Confidential Contracts
- Zama Skills for AI coding agents: github.com/zama-ai/skills
- Goldsky guide to indexing confidential transfers
- Help: developer@zama.org

**BSC testnet addresses:**
- Confidential token registry: `0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43`
- cUSDCMock: `0xbD875FBC6048461f703691793049Da082CeF9e78`
- USDCMock: `0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc`
- Protocol contracts, RPC and chain ID: see the Zama Foundry reference

---

### Track 3: Shielded Labs x NoirWallet, Bringing ZEC to BNB Chain ($10,000)

**The idea:** Zcash (ZEC) is one of the best-known privacy coins. This track wants real ways to use ZEC with BNB Chain.

**What to build:** a practical ZEC integration, for example:
- Private or cross-chain payments
- Swaps
- Loans backed by ZEC
- Funding a wallet with ZEC

You can build a new app or add ZEC features to an app you already have.

**Minimum to qualify:** at least one complete flow that others can verify, with a meaningful link to BNB Chain. Native ZEC and the NoirWallet Zcash Wallet Adapter are recommended, but other compatible tools are allowed.

**What to submit:**
- A demo people can access, or clear steps to run it themselves
- A GitHub repo with setup and integration instructions
- Proof it works, such as transaction hashes
- A short write-up: the problem, how ZEC is used, and why it's good for BNB Chain (if you're extending an existing app, say what's new)

**How it's judged:** functionality, ZEC adoption, value to BNB Chain, user experience, adoption potential.

**Resources:** github.com/NoirWallet/zcash-wallet-adapter, zknoir.com, zcash.readthedocs.io, shieldedlabs.net

---

### Track 4: AnomaPay, Onchain Privacy Made Easy ($10,000)

**The idea:** privacy tools are often hard to use. This track is about making onchain privacy simple for normal people.

**Good to know:** this is the most open track. **Technical builds, projects made with AI help, and even non-code entries** (like education content) are welcome.

**Example ideas:**
- Private gifts and recurring payments
- Small "shielded" mini-apps
- Payroll or payouts
- AI agents that send or receive private payments
- A different frontend for AnomaPay
- Telegram mini-apps
- Privacy education and onboarding

**How it's judged** (still marked provisional):
- How well it uses AnomaPay
- Real value for users
- How easy it is to use
- Overall quality (technical depth is a bonus)

**Resources:** anomapay.app, docs.anoma.net/anoma-pay-introduction, docs.anoma.net/sdk-overview

---

### Track 5: Nym, Network Privacy for Wallets, Apps and Agents ($10,000)

**The idea:** even if your transaction is private, your **internet traffic** can still give you away. Your IP address and the timing of requests can reveal who you are. Nym's **mixnet** hides this by mixing traffic so it can't be traced back to you.

**What to build:** a BNB Chain wallet, dApp or AI agent that sends its network traffic through the Nym mixnet, plus proof that it really does.

**Examples:**
- A BSC wallet or dApp that sends its RPC calls through the mixnet
- A shielded-pool client that also hides network metadata
- A BNB Chain agent that routes its RPC and API calls through the mixnet

**You must include a routing report that:**
1. Lists every outgoing connection and says whether it uses the mixnet or the normal internet, and explains any exception
2. Shows which IP an echo service sees with the mixnet and without it
3. Shows how you detect or block traffic that accidentally skips the mixnet
4. Compares speed (latency) for at least 3 real flows, with and without the mixnet

**How it's judged (with weights):**

| Criteria | Weight |
|---|---|
| How much of the network traffic is covered | 30% |
| Quality of the routing report | 25% |
| Works end to end on BNB Chain | 25% |
| Use of the BNB stack | 20% |

**Not in scope:** grid trading, MEV-sensitive swaps, bulk uploads, B402 merchant-to-facilitator traffic, and hiding onchain addresses.

**Resources:** Nym docs for mix-fetch, smolmix, integration and routing proof, and browser routing checks (all under nym.com/docs/developers), plus the BSC JSON-RPC docs and docs.bnbchain.org.

---

### Track 6: Flap, Privacy-Powered Token Launches ($5,000)

**The idea:** Flap is a platform for launching tokens. This track mixes Flap's launch tools with privacy.

**What to build:** connect **Flap Pool Launch** with a privacy technology and show a working prototype. Ideas:
- Confidential auctions
- Private fundraising
- Anonymous participation
- Privacy-friendly rewards

**Note:** Flap's detailed rules were still "preliminary" when I checked.

**How it's judged** (provisional): Flap Pool Launch integration, privacy design, originality and usefulness, working prototype.

**Resources:** docs.flap.sh (Pool Launch builder guide and contract addresses), github.com/flap-sh/FlapPoolLaunchVaultExample

---

### Track 7: Four.meme, Private Moves, Public Memes ($5,000)

**The idea:** memecoin trading is very public, and that makes it easy to front-run people or copy their moves. This track asks for privacy tools for launching, trading, owning or using memecoins and other onchain assets.

**Key point:** you must clearly explain **what stays private, who can still see it, and how others can check the rules were followed.**

**Example ideas:**
- Fair launches with sealed commitments and allocation rules anyone can audit
- Trading tools that hide what you're about to do
- Token-gated groups where you prove you qualify without exposing your wallet
- Collectibles with provable fairness
- Simulated portfolios where you choose what to reveal

**Build with OpenFour:** use OpenFour Hub, or OpenFour Boost as your launchpad base. Direct integration is encouraged, and you're expected to show a realistic path to working with OpenFour and BNB Chain.

**What to submit (this track asks for a lot):**
- Project and team info, target user, the problem, and the value to the ecosystem
- A public repo with a license and credits, a prototype others can reproduce, and a **2 to 3 minute** demo
- Architecture, privacy model, tests, known limits, ways it could be misused, and your next milestone
- What you built before vs. what's new
- Clear labels on anything simulated or mocked
- The partner form: forms.gle/PHLkDp7UPaMd7tog8

Good news: **simulations with test data may count**, and you don't need a mainnet deployment or to buy any tokens.

**How it's judged (provisional weights):**

| Criteria | Weight |
|---|---|
| Privacy and threat model | 30% |
| Ecosystem fit | 25% |
| Innovation | 20% |
| Execution, tests, security thinking | 15% |
| User experience | 10% |

**Prizes:** 1st $3,000, 2nd $2,000. The track's own deadline was still "pending", so watch for updates.

**Resources:** OpenFour Builder Guide (Notion, linked from the page), four.meme, OpenFour's developer post on X.

---

### Track 8: Privacy Pools, Private Payments, Swaps, and Yield ($2,500)

**The idea:** Privacy Pools let people transact privately while still being able to prove their funds aren't from bad sources.

**What to build:** add private payments, swaps or yield to an app on BNB Chain. Ideas: wallets, payroll, store checkout, sending money abroad, treasury management, payments for AI agents.

**Must do:** use the **Privacy Pools v2 TypeScript SDK** for at least one core action (deposit, transfer, withdraw, swap or yield), and show the private flow working on BNB Chain mainnet or testnet.

**What to submit:**
- A public repo with setup steps, a working demo, and addresses of any deployed contracts
- A video of up to **3 minutes**
- A short write-up: the user problem, which SDK features you used, and what stays private
- The four standard HackQuest links

**How it's judged (with weights):**

| Criteria | Weight |
|---|---|
| Real-world usefulness | 30% |
| Use of v2 features | 25% |
| User experience | 20% |
| Privacy design | 15% |
| Technical execution | 10% |

**Resources:** docs.privacypools.com (quickstart, SDK, BNB deployments), github.com/0xbow-io/privacy-pools-v2-monorepo, Telegram t.me/privacypoolspublic

---

### Track 9: Hinkal, Private Transactions on BNB Chain ($2,500)

**The idea:** Hinkal offers tools to make transactions private.

**What to build:** a BNB Chain app with a private transaction at its heart. Examples: payroll, store checkout, treasury and settlement, selective disclosure, payments for AI agents or creators.

**Must do:** use Hinkal's **SDK, API, Wallet-as-a-Service, or MCP** to ship at least one complete flow on **BNB Chain mainnet**. Note: this one is mainnet, not testnet. Supported patterns:
- Public to private
- Private to private
- Private to public
- Public to public, with private routing

**What to submit:** a demo of the full flow, the user problem, how you used Hinkal, what stays private, and the four standard HackQuest links.

**How it's judged** (provisional): real-world usefulness, full integration on mainnet, privacy design (what's protected and where the limits are), ease of use.

**Resources:** hinkal.io/docs (integration comparison, SDK, API, Wallet-as-a-Service quickstart, MCP overview)

---

## 6. Which track should you pick?

Here's how I'd think about it:

| If you... | Look at |
|---|---|
| Know Solidity well and like cryptography | **Zama** (FHE): big prize, great docs and templates |
| Like networking or infrastructure work | **Nym**: clear rules and clear scoring |
| Aren't a strong coder, or are good at design or teaching | **AnomaPay**: non-code entries are allowed |
| Build AI agents | **NEAR Intents** (confidential agents), **Nym**, **Hinkal** or **Zama** |
| Are into memecoins and launchpads | **Four.meme** or **Flap** |
| Want something you can scope well and finish | **Privacy Pools** or **Hinkal**: smaller prizes, but probably fewer rivals |
| Already have an app | **Shielded Labs x NoirWallet**: you can add ZEC to an existing app |

**Mainnet vs testnet:**
- Testnet: Zama (BSC testnet)
- Mainnet or testnet: Privacy Pools
- **Mainnet required:** Hinkal
- No mainnet needed: Four.meme (simulations allowed)

---

## 7. Tips for a stronger entry

These come from what almost every track's judging criteria have in common:

1. **Make the privacy part obvious.** Every track asks some version of "what stays private, and from whom?" Answer it in one clear sentence near the top of your README and your video.
2. **Be honest about the limits.** Several tracks score you on knowing where your privacy *stops*. Saying so earns you points.
3. **Make it work end to end.** A small app that works beats a big idea that only half works.
4. **Show a real user.** "Who would actually use this?" comes up again and again.
5. **Make it easy for judges to check.** Live demo links, transaction hashes, clear setup steps.
6. **Keep the video short.** Most tracks want 3 minutes or less.
7. **Don't forget the four HackQuest links**: repo, website, X post, video.
8. **Submit early.** Time zones aren't clear for most tracks.

---

## 8. Things that weren't clear on the page

These were missing or unfinished when I read the page:

- **Team size and eligibility rules** aren't listed.
- **There's no judges list.**
- **There's no FAQ.**
- **How each prize is split between winners** is still "pending" for most tracks.
- **Four.meme's own deadline** is "pending".
- **Flap's rules** are "preliminary".
- **AWS credit details** are "forthcoming".
- **The time zone** for the main deadline isn't stated (Zama uses UTC).

If any of these matter to you, ask in the community channels below.

---

## 9. Community and help

- **Discord:** discord.gg/bnbchain
- **Telegram:** t.me/+MhiOLT0YUnlmNWFk
- **X (Twitter):** x.com/BNBCHAIN
- **BNB Chain developer docs:** docs.bnbchain.org
- **Zama help:** developer@zama.org, plus office hours on Dec 22, 2026
- **Privacy Pools Telegram:** t.me/privacypoolspublic

---

## 10. Short glossary

- **BNB Smart Chain (BSC):** BNB Chain's main smart contract blockchain. It works like Ethereum, so it uses Solidity.
- **Testnet / Mainnet:** a testnet is a practice network with free fake tokens. Mainnet is the real network with real money.
- **FHE (Fully Homomorphic Encryption):** lets a computer do calculations on data that stays encrypted the whole time.
- **Mixnet:** a network that shuffles and delays messages so nobody can tell who's talking to whom.
- **Intents:** you say what result you want, and someone else figures out how to get it.
- **Shielded transaction:** a transaction where amounts and/or addresses are hidden.
- **Selective disclosure:** keeping data private by default, but choosing to show certain parts to certain people (like an auditor).
- **cUSDT:** a confidential (encrypted) version of USDT, used for Zama's prizes.
- **RPC:** the connection your wallet or app uses to talk to the blockchain.
- **SDK:** a ready-made toolkit that makes it easier to use a service in your code.
