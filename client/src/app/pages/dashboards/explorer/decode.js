import { decodeEventLog, decodeFunctionData } from "viem";

import { targetChain } from "configs/chains.config";
import { PAYROLL, TOKEN, payrollAbi, tokenAbi } from "configs/contracts.config";

export const chainId = targetChain.id;
export const symbol = targetChain.nativeCurrency.symbol;
export const RECENT_BLOCKS = 25;
export const ADDRESS_SCAN_BLOCKS = 2000;

// Contracts we can decode, plus well-known local addresses
export const CONTRACTS = [
  { address: TOKEN, name: "ConfidentialToken", abi: tokenAbi },
  { address: PAYROLL, name: "ConfidentialPayroll", abi: payrollAbi },
].filter((c) => c.address);

const KNOWN = {
  "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266": "Hardhat #0 (deployer)",
  "0xa0ee7a142d267c1f36714e4a8f75612f20a79720": "Hardhat #9 (gas faucet)",
  "0x50157cffd6bbfa2dece204a89ec419c23ef5755d": "Zama ACL",
  "0x36772142b74871f255cbd7a3e89b401d3e45825f": "Zama InputVerifier",
  "0x901f8942346f7ab3a01f6d7613119bca447bb030": "Zama KMSVerifier",
  "0x44aa028fd264c76bf4a8f8b4d8a5272f6ae25cac": "Zama ProtocolConfig",
};

export const contractAt = (address) =>
  CONTRACTS.find((c) => c.address.toLowerCase() === address?.toLowerCase());
export const nameOf = (address) =>
  contractAt(address)?.name ?? KNOWN[address?.toLowerCase()];

export function decodeCall(tx) {
  if (!tx.to) return { method: "Contract creation" };
  const contract = contractAt(tx.to);
  if (!tx.input || tx.input === "0x") return { method: "Transfer" };
  if (!contract) return { method: tx.input.slice(0, 10) };
  try {
    const { functionName, args = [] } = decodeFunctionData({
      abi: contract.abi,
      data: tx.input,
    });
    const item = contract.abi.find(
      (x) =>
        x.type === "function" &&
        x.name === functionName &&
        (x.inputs?.length ?? 0) === args.length,
    );
    return { method: functionName, inputs: item?.inputs ?? [], args };
  } catch {
    return { method: tx.input.slice(0, 10) };
  }
}

export function decodeLog(log) {
  const contract = contractAt(log.address);
  if (!contract) return { name: null };
  try {
    const { eventName, args } = decodeEventLog({
      abi: contract.abi,
      data: log.data,
      topics: log.topics,
    });
    const item = contract.abi.find(
      (x) => x.type === "event" && x.name === eventName,
    );
    return { name: eventName, inputs: item?.inputs ?? [], args };
  } catch {
    return { name: null };
  }
}

export function age(timestamp) {
  const s = Math.max(0, Math.floor(Date.now() / 1000) - Number(timestamp));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
