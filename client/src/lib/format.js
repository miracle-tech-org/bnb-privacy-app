import { formatUnits, parseUnits } from "viem";
import { DECIMALS } from "configs/contracts.config";

/** 1234500000n → "1,234.5" */
export function formatAmount(value) {
  if (value === null || value === undefined) return "—";
  const n = Number(formatUnits(BigInt(value), DECIMALS));
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** "1,234.5" → 1234500000n (throws on bad input) */
export function parseAmount(text) {
  const clean = String(text).replace(/,/g, "").trim();
  if (!/^\d+(\.\d{0,6})?$/.test(clean))
    throw new Error("Enter a number, like 2500 or 2500.50");
  return parseUnits(clean, DECIMALS);
}

export function shortAddress(address) {
  return address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "";
}

export function formatDate(seconds) {
  const s = Number(seconds);
  if (!s) return "Never";
  return new Date(s * 1000).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
