import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createSiweMessage } from "viem/siwe";
import { useAccount, useConfig } from "wagmi";
import { signMessage } from "wagmi/actions";
import { api, setAuthToken } from "lib/api";
import { friendlyError } from "lib/errors";
import { targetChain } from "configs/chains.config";
import { forgetPermit } from "lib/fhevm";
import { withWallet } from "lib/wallet";
import { AuthContext } from "./context";

// Wallet sign-in (SIWE): one free signature, no transaction. The server returns a session token,
// kept per address so switching back to an account doesn't ask again.
//
// Done here rather than with RainbowKit's built-in sign-in step, because that step only works once the
// wallet is already on one of the app's networks, and MetaMask starts on Ethereum. Signing a message
// works on any network, so the order is: connect → sign in → switch network (see WalletGuard).
//
// status: 'loading' (checking a saved session) | 'unauthenticated' | 'signing' | 'authenticated'
//
// The context keeps the template's auth API (isAuthenticated, isInitialized, user, login, logout), so the
// template's AuthGuard, GhostGuard and SplashScreen work unchanged.

const STORAGE_KEY = "bnb-privacy.sessions";

function loadSessions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}
function saveSession(address, session) {
  const all = loadSessions();
  if (session) all[address.toLowerCase()] = session;
  else delete all[address.toLowerCase()];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function AuthProvider({ children }) {
  const config = useConfig();
  const { address, status: connection } = useAccount();
  // The status belongs to one account: right after a switch, the new account is never seen as signed in
  const [auth, setAuth] = useState({ owner: null, status: "loading" });
  const owner = address?.toLowerCase() ?? null;
  const status = auth.owner === owner ? auth.status : "loading";
  const [error, setError] = useState(null);
  const current = useRef(address);
  current.current = address;
  const setStatus = useCallback(
    (next, who = owner) => setAuth({ owner: who, status: next }),
    [owner],
  );

  // When the account changes, reuse its saved session if the server still accepts it
  useEffect(() => {
    let cancelled = false;
    setError(null);
    if (!address) {
      setAuthToken(null);
      setStatus(
        connection === "reconnecting" || connection === "connecting"
          ? "loading"
          : "unauthenticated",
      );
      return;
    }
    const saved = loadSessions()[address.toLowerCase()];
    if (!saved || saved.expiresAt < Date.now()) {
      setAuthToken(null);
      setStatus("unauthenticated");
      return;
    }
    setAuthToken(saved.token);
    setStatus("loading");
    api
      .me()
      .then((me) => {
        if (cancelled) return;
        if (me.address === address.toLowerCase()) setStatus("authenticated");
        else throw new Error("session for another wallet");
      })
      .catch(() => {
        if (cancelled) return;
        saveSession(address, null);
        setAuthToken(null);
        setStatus("unauthenticated");
      });
    return () => {
      cancelled = true;
    };
  }, [address, connection, setStatus]);

  const signIn = useCallback(async () => {
    const signer = address;
    if (!signer) return false;
    setError(null);
    setStatus("signing");
    try {
      const { nonce } = await api.nonce();
      const message = createSiweMessage({
        domain: window.location.host,
        address: signer,
        statement:
          "Sign in to BNB Privacy. This is free and does not send a transaction.",
        uri: window.location.origin,
        version: "1",
        chainId: targetChain.id, // the app's network, whatever network the wallet is on right now
        nonce,
      });
      const signature = await withWallet(config, () =>
        signMessage(config, { account: signer, message }),
      );
      const session = await api.verify(message, signature);
      if (current.current !== signer) return false; // account switched while signing
      saveSession(session.address, session);
      setAuthToken(session.token);
      setStatus("authenticated");
      return true;
    } catch (e) {
      if (current.current !== signer) return false;
      setError(friendlyError(e));
      setStatus("unauthenticated");
      return false;
    }
  }, [address, config, setStatus]);

  const signOut = useCallback(() => {
    if (address) {
      saveSession(address, null);
      forgetPermit(address);
    }
    setAuthToken(null);
    setStatus("unauthenticated");
  }, [address, setStatus]);

  // The splash screen waits for the first answer only: later account switches never blank the app
  const initialized = useRef(false);
  if (status !== "loading") initialized.current = true;

  const isAuthenticated = status === "authenticated";
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: ["profile", owner],
    queryFn: () => api.getMe(),
    enabled: isAuthenticated,
    retry: false,
  });
  const updateProfile = useCallback(
    async (displayName) => {
      const saved = await api.saveMe(displayName);
      queryClient.setQueryData(["profile", owner], saved);
      return saved;
    },
    [owner, queryClient],
  );

  const user = isAuthenticated
    ? { address, displayName: profile.data?.displayName || null }
    : null;

  return (
    <AuthContext
      value={{
        status,
        isAuthenticated,
        isInitialized: initialized.current,
        isLoading: status === "loading" || status === "signing",
        user,
        errorMessage: error,
        error,
        signIn,
        signOut,
        login: signIn,
        logout: signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext>
  );
}
