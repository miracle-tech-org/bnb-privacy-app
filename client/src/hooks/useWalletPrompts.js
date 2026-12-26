import { useEffect, useRef } from "react";
import { useAccount, useConfig } from "wagmi";

import { useAuthContext } from "app/contexts/auth/context";
import { ensureChain, isWrongChain } from "lib/wallet";

/**
 * Walks a connected wallet through the two steps it needs, in an order that works with every wallet:
 *   1. sign in: asked for automatically, once per account (also after switching accounts in the wallet)
 *   2. right network: asked for once after sign-in; if declined, the NetworkBanner keeps a "Switch" button
 * Each prompt is asked once per account, so closing a wallet window never leads to a loop of popups.
 */
export function useWalletPrompts() {
  const config = useConfig();
  const { address, chainId, isConnected } = useAccount();
  const { status, signIn } = useAuthContext();
  const prompted = useRef({ signIn: new Set(), chain: new Set() });
  const key = address?.toLowerCase();

  useEffect(() => {
    if (
      !isConnected ||
      !key ||
      status !== "unauthenticated" ||
      prompted.current.signIn.has(key)
    )
      return;
    prompted.current.signIn.add(key);
    signIn();
  }, [isConnected, key, status, signIn]);

  const wrong = isConnected && isWrongChain(chainId);
  useEffect(() => {
    if (!wrong || status !== "authenticated" || prompted.current.chain.has(key))
      return;
    prompted.current.chain.add(key);
    ensureChain(config).catch(() => {});
  }, [wrong, status, key, config]);
}
