import { env } from "configs/env.config";

// Session token from wallet sign-in (SIWE). Set by AuthProvider.
let authToken = null;
export function setAuthToken(token) {
  authToken = token;
}
export function hasAuthToken() {
  return Boolean(authToken);
}

async function request(path, { method = "GET", body } = {}) {
  const res = await fetch(`${env.apiUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok)
    throw Object.assign(
      new Error(data?.error ?? `Request failed (${res.status})`),
      { status: res.status },
    );
  return data;
}

export const api = {
  health: () => request("/health"),

  // Wallet sign-in
  nonce: () => request("/auth/nonce"),
  verify: (message, signature) =>
    request("/auth/verify", { method: "POST", body: { message, signature } }),
  me: () => request("/auth/me"),

  // Profiles
  getUser: (address) => request(`/users/${address}`),
  getMe: () => request("/users/me"),

  // Public payroll events, indexed by the server (no eth_getLogs in the browser)
  listRuns: (companyId) => request(`/companies/${companyId}/runs`),
  listPayments: (companyId, employee) =>
    request(`/companies/${companyId}/payments?employee=${employee}`),
  saveMe: (displayName) =>
    request("/users/me", { method: "PUT", body: { displayName } }),

  // Transaction log (hashes only)
  listTransactions: (from) =>
    request(`/transactions${from ? `?from=${from}` : ""}`),
  recordTransaction: (txHash, action) =>
    request("/transactions", { method: "POST", body: { txHash, action } }),

  // Employer's private labels for employee addresses
  labels: (companyId) => request(`/companies/${companyId}/labels`),
  saveLabel: (companyId, employee, label) =>
    request(`/companies/${companyId}/labels/${employee}`, {
      method: "PUT",
      body: label,
    }),

  // Gas faucet
  faucetStatus: (address) => request(`/faucet?address=${address}`),
  claimFaucet: (address) =>
    request("/faucet", { method: "POST", body: { address } }),
};
