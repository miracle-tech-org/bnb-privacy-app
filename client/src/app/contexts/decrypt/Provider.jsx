import { useCallback, useEffect, useRef, useState } from "react";
import { useAccount, useConfig, usePublicClient } from "wagmi";
import { getWalletClient } from "wagmi/actions";
import { zeroHash } from "viem";
import { targetChain } from "configs/chains.config";
import { PAYROLL, TOKEN, isDeployed } from "configs/contracts.config";
import { decryptHandles, hasPermit, preloadFhevm } from "lib/fhevm";
import { friendlyError } from "lib/errors";
import { ensureChain, withWallet } from "lib/wallet";
import { DecryptContext } from "./context";

// Decrypted values, kept in memory for this account only (cleared on account switch, never stored).
// handle → bigint. A zero handle means "never set", which is shown as 0 without asking the network.
//
// Requests run one at a time (a queue), and each checks what is still missing when its turn comes,
// so a click and an automatic reveal can never race each other. Every request has a time limit, so a
// wallet window that was closed or forgotten can never leave the button stuck.

const SIGN_TIMEOUT_MS = 3 * 60_000; // time to answer the wallet's signature request
const DECRYPT_TIMEOUT_MS = 90_000; // KMS round trip (seconds on testnet, instant locally)

class TimeoutError extends Error {}
function withTimeout(promise, ms, message) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new TimeoutError(message)), ms);
    }),
  ]);
}

export function DecryptProvider({ children }) {
  const { address } = useAccount();
  const config = useConfig();
  const publicClient = usePublicClient({ chainId: targetChain.id });
  const [values, setValues] = useState(() => new Map());
  const [pending, setPending] = useState(0); // number of queued or running requests
  const [stage, setStage] = useState(null); // null | 'loading' | 'sign' | 'decrypt'
  const [error, setError] = useState(null);
  const [, setPermitVersion] = useState(0); // re-render once a permit is signed

  // Source of truth, updated synchronously (state only catches up on the next render)
  const store = useRef({ owner: address, map: new Map() });
  const queue = useRef(Promise.resolve());

  // New account: forget everything. Requests still running for the old account are dropped (see below).
  if (store.current.owner !== address)
    store.current = { owner: address, map: new Map() };
  useEffect(() => {
    setValues(new Map());
    setError(null);
  }, [address]);

  // Load the FHE SDK while the user looks at the page, so the first "Decrypt" click is quick
  useEffect(() => {
    if (address && publicClient && isDeployed) preloadFhevm(publicClient);
  }, [address, publicClient]);

  /** Decrypts handles from one contract. Returns true on success. Asks for one signature per day. */
  const reveal = useCallback(
    (contractAddress, handles) => {
      const owner = address;
      const job = async () => {
        const mine = store.current.owner === owner ? store.current : null;
        if (!mine) return false; // account changed while this request waited
        const unique = [...new Set(handles.filter(Boolean))];
        unique
          .filter((h) => h === zeroHash)
          .forEach((h) => mine.map.set(h, 0n));
        const todo = unique.filter((h) => !mine.map.has(h));
        if (todo.length) {
          const signing = !hasPermit(owner);
          // The permit is signed for the app's network: the wallet must be on it
          if (signing) await ensureChain(config);
          const clear = await withTimeout(
            withWallet(config, async () => {
              // Fresh wallet client for THIS account (a cached one can lag behind an account switch)
              // With a saved permit the wallet isn't asked anything, so its network doesn't matter then
              const walletClient = await getWalletClient(
                config,
                signing
                  ? { chainId: targetChain.id, account: owner }
                  : { account: owner },
              );
              return decryptHandles({
                publicClient,
                walletClient,
                contractAddress,
                handles: todo,
                permitContracts: [TOKEN, PAYROLL],
                onStage: (s) => store.current === mine && setStage(s),
              });
            }),
            signing ? SIGN_TIMEOUT_MS + DECRYPT_TIMEOUT_MS : DECRYPT_TIMEOUT_MS,
            signing
              ? "No answer from your wallet. Open it, approve or reject the pending request, then try again."
              : "Decryption is taking too long. Check your connection and try again.",
          );
          if (
            clear.length !== todo.length ||
            clear.some((v) => v === undefined)
          )
            throw new Error(
              `Asked to decrypt ${todo.length} values but got ${clear.length} back. Try again.`,
            );
          if (store.current !== mine) return false; // account changed during the request: drop the result
          todo.forEach((h, i) => mine.map.set(h, clear[i]));
          if (signing) setPermitVersion((v) => v + 1);
        }
        if (store.current === mine) setValues(new Map(mine.map));
        return true;
      };

      setError(null);
      setPending((n) => n + 1);
      const run = queue.current.then(job).catch((e) => {
        if (store.current.owner === owner)
          setError(e instanceof TimeoutError ? e.message : friendlyError(e));
        return false;
      });
      queue.current = run;
      return run.finally(() => {
        setPending((n) => n - 1);
        setStage(null);
      });
    },
    [address, config, publicClient],
  );

  return (
    <DecryptContext
      value={{
        values,
        reveal,
        pending: pending > 0,
        stage,
        error,
        clearError: () => setError(null),
        unlocked: hasPermit(address),
      }}
    >
      {children}
    </DecryptContext>
  );
}
