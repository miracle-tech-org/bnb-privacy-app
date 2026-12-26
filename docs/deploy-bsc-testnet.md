# Deploy to BSC testnet: checklist

Everything is built and tested on the local chain. Going live on BSC testnet takes about 20 minutes, and most of
it is waiting for the faucet. You need **two testnet-only wallets**: a deployer and a gas faucet. Never use a
wallet that holds real funds.

> New to wallets and faucets? Start with the step-by-step [testnet keys guide](testnet-keys-guide.md).

## 1. Fund two wallets

- [ ] Create a **deployer** wallet and a **faucet** wallet (for example two new MetaMask accounts).
- [ ] Get tBNB for both from the [BNB Chain testnet faucet](https://www.bnbchain.org/en/testnet-faucet).
      The deployer needs about **0.05 tBNB**. The faucet needs **0.005 tBNB per user** you expect.

## 2. Deploy the contracts

```bash
cd contracts
npx hardhat keystore set BSC_TESTNET_RPC_URL       # e.g. https://data-seed-prebsc-1-s1.bnbchain.org:8545
npx hardhat keystore set BSC_TESTNET_PRIVATE_KEY   # deployer key (stored encrypted, not in a file)
cd ..
npm run contracts:deploy:testnet                   # deploys token + payroll, then syncs ABIs and addresses
```

- [ ] Check that `client/src/contracts/deployments.json` now has a `"97"` entry with both addresses.
- [ ] Optional: verify the source on BscScan. Get a free API key at [etherscan.io](https://etherscan.io/apidashboard)
      (one key covers BscScan too), then run:
      ```bash
      cd contracts && npx hardhat keystore set ETHERSCAN_API_KEY && cd ..
      npm run contracts:verify:testnet
      ```

## 3. Switch the app to chain 97

`client/.env`:
```
VITE_CHAIN_ID=97
VITE_WALLETCONNECT_PROJECT_ID=<free ID from cloud.reown.com, for mobile wallets>
```

`server/.env`:
```
CHAIN_ID=97
RPC_URL=https://data-seed-prebsc-1-s1.bnbchain.org:8545
FAUCET_PRIVATE_KEY=<faucet wallet key>
FAUCET_AMOUNT=0.005
SESSION_SECRET=<node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
CLIENT_ORIGIN=http://localhost:3000
```

- [ ] `npm run dev`, open http://localhost:3000, and run through the flow once by hand.
- [ ] Automated run with video (the same 16 steps as locally, against the real network and Zama relayer):
      ```bash
      APP_URL=http://localhost:3000 npm run e2e:bsc
      ```
      Video: `e2e/videos/payroll-demo-bsc-testnet.webm`.

## 4. Host the live demo

| Part | Suggested host | Settings |
|---|---|---|
| MongoDB | MongoDB Atlas (free M0) | Copy the connection string into `MONGODB_URI` |
| API | Render or Railway (Node web service) | Root `server`, start `npm start`, env from `server/.env`, plus `NODE_ENV=production`, `TRUST_PROXY=1`, `CLIENT_ORIGIN=https://<your-site>` |
| Web app | Vercel or Netlify | Root `client`, build `npm run build`, output `dist`. Env: `VITE_CHAIN_ID=97`, `VITE_API_URL=https://<your-api>/api`, `VITE_WALLETCONNECT_PROJECT_ID` |

- [ ] Add a SPA rewrite so `/payroll/employer` and the other routes load `index.html` (Vercel does this for Vite by default;
      on Netlify add `/* /index.html 200` to `client/public/_redirects`).
- [ ] `CLIENT_ORIGIN` must exactly match the site's origin: it is used for CORS **and** for the sign-in domain check.
- [ ] Open the live site from a fresh browser profile with MetaMask on BSC testnet and run the flow.

## 5. Submission

- [ ] Put the contract addresses and BscScan links in the README table.
- [ ] Put the live demo URL in the README.
- [ ] Record the pitch ([pitch-script.md](pitch-script.md)) and post the thread ([x-thread.md](x-thread.md)).

## Going to mainnet later

`npm run deploy:bsc --prefix contracts` deploys to BSC mainnet (chain 56). That network is already configured in
Hardhat and in Zama's chain config. Before you do:

- Remove or restrict `claim()` in the token. It is a test faucet. For real payroll, wrap a real stablecoin into a
  confidential token instead of minting.
- Turn the gas faucet off (the server already refuses to run it on chain 56).
- Get an independent audit of both contracts.
