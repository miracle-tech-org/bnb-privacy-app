// Copies contract ABIs and deployed addresses from the Hardhat project into the React app.
//   - ABIs:      contracts/artifacts/contracts/*.sol/*.json      → client/src/contracts/abis/*.json
//   - Addresses: contracts/ignition/deployments/chain-<id>/...   → client/src/contracts/deployments.json
//                                                                 + server/src/contracts/deployments.json
// Run after compiling or deploying:  npm run sync-abi   (the deploy scripts run it for you)

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const artifactsDir = join(root, 'contracts', 'artifacts', 'contracts');
const deploymentsDir = join(root, 'contracts', 'ignition', 'deployments');
const outDir = join(root, 'client', 'src', 'contracts');
const abiDir = join(outDir, 'abis');

// ---- ABIs
let sourceDirs;
try {
  sourceDirs = await readdir(artifactsDir);
} catch {
  console.error('No artifacts found. Run `npm run contracts:compile` first.');
  process.exit(1);
}
await mkdir(abiDir, { recursive: true });

let count = 0;
for (const sol of sourceDirs.filter((d) => d.endsWith('.sol'))) {
  for (const file of await readdir(join(artifactsDir, sol))) {
    if (!file.endsWith('.json') || file.endsWith('.dbg.json')) continue;
    const artifact = JSON.parse(await readFile(join(artifactsDir, sol, file), 'utf8'));
    if (!artifact.abi?.length || artifact.bytecode === '0x') continue; // skip interfaces
    const name = artifact.contractName ?? file.replace('.json', '');
    await writeFile(join(abiDir, `${name}.json`), JSON.stringify(artifact.abi, null, 2) + '\n');
    console.log(`  abi  ${name}.json`);
    count++;
  }
}
console.log(`Synced ${count} ABI(s)`);

// ---- Deployed addresses, per chain id
// Start from the committed file so chains deployed elsewhere (e.g. BSC testnet from a laptop) survive a
// build on a machine without their ignition folder; each chain found below replaces its own entry.
let deployments = {};
try {
  deployments = JSON.parse(await readFile(join(outDir, 'deployments.json'), 'utf8'));
} catch {
  /* first sync */
}
let chains = [];
try {
  chains = (await readdir(deploymentsDir)).filter((d) => d.startsWith('chain-'));
} catch {
  /* nothing deployed yet */
}
for (const dir of chains) {
  const chainId = dir.slice('chain-'.length);
  try {
    const raw = JSON.parse(await readFile(join(deploymentsDir, dir, 'deployed_addresses.json'), 'utf8'));
    const entry = {};
    for (const [key, address] of Object.entries(raw)) entry[key.split('#')[1]] = address; // "Module#Contract"
    // Earliest deployment block: the app reads event history from here (public RPCs refuse scans from block 0)
    try {
      const journal = await readFile(join(deploymentsDir, dir, 'journal.jsonl'), 'utf8');
      const blocks = [...journal.matchAll(/"blockNumber":(\d+)/g)].map((m) => Number(m[1]));
      if (blocks.length) entry.fromBlock = Math.min(...blocks);
    } catch {
      /* no journal */
    }
    deployments[chainId] = entry;
    console.log(`  addr chain ${chainId}: ${Object.entries(entry).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  } catch {
    /* incomplete deployment */
  }
}
const json = JSON.stringify(deployments, null, 2) + '\n';
await writeFile(join(outDir, 'deployments.json'), json);
// The server reads the payroll address to check company owners on-chain
await mkdir(join(root, 'server', 'src', 'contracts'), { recursive: true });
await writeFile(join(root, 'server', 'src', 'contracts', 'deployments.json'), json);
console.log(`Synced addresses for ${Object.keys(deployments).length} chain(s)`);
