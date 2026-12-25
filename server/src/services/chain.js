// One read client for the chain the app runs on (CHAIN_ID), shared by the faucet and on-chain checks.
import { createPublicClient, http } from 'viem';
import { bsc, bscTestnet, hardhat } from 'viem/chains';
import { env } from '../config/env.js';

const CHAINS = { [bsc.id]: bsc, [bscTestnet.id]: bscTestnet, [hardhat.id]: hardhat };

export const chain = CHAINS[env.chainId];
if (!chain) throw new Error(`Unsupported CHAIN_ID ${env.chainId} (use 31337, 97 or 56)`);

export const transport = http(env.rpcUrl);
export const publicClient = createPublicClient({ chain, transport });
