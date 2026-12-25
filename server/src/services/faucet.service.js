// Gas faucet: sends a small amount of the native coin to new users so they can pay for transactions.
//   - BSC testnet (CHAIN_ID=97): sends tBNB from a dedicated TESTNET-ONLY hot wallet.
//   - Local Hardhat (CHAIN_ID=31337): sends test ETH from one of Hardhat's prefunded accounts.

import { createWalletClient, formatEther, parseEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { bscTestnet, hardhat } from 'viem/chains';
import { chain as appChain, publicClient, transport } from './chain.js';
import { env } from '../config/env.js';

// Never run a faucet on mainnet
const TEST_CHAINS = [bscTestnet.id, hardhat.id];

const cfg = env.faucet;
const chain = TEST_CHAINS.includes(appChain.id) ? appChain : undefined;
if (cfg.privateKey && !chain) {
  throw new Error(`The faucet only runs on test chains (97 or 31337), but CHAIN_ID is ${env.chainId}`);
}

export const faucetEnabled = Boolean(cfg.privateKey);
export const dripAmount = parseEther(cfg.amount);
export const minBalance = parseEther(cfg.minBalance);
export const symbol = chain?.nativeCurrency.symbol ?? 'tBNB';


const account = faucetEnabled ? privateKeyToAccount(cfg.privateKey) : undefined;
const walletClient = account ? createWalletClient({ account, chain, transport }) : undefined;

export const faucetAddress = account?.address;

if (faucetEnabled) console.log(`Faucet enabled on ${chain.name}: ${faucetAddress} drips ${cfg.amount} ${symbol}`);
else console.log('Faucet disabled (FAUCET_PRIVATE_KEY is empty)');

export function getBalance(address) {
  return publicClient.getBalance({ address });
}

export async function getFaucetBalance() {
  return faucetEnabled ? getBalance(faucetAddress) : 0n;
}

// Sends the drip and returns the tx hash without waiting for confirmation,
// so the user gets a fast answer and the client waits for the receipt itself.
// Sends are queued one at a time so two claims never pick the same nonce.
let queue = Promise.resolve();
export function sendDrip(to) {
  if (!walletClient) return Promise.reject(new Error('Faucet is disabled'));
  const run = queue.then(() => walletClient.sendTransaction({ to, value: dripAmount }));
  queue = run.catch(() => {}); // keep the queue going after a failure
  return run;
}

export { formatEther, publicClient };
