import { useEffect, useRef } from "react";
import { createSafeContext } from "utils/createSafeContext";

export const [DecryptContext, useDecrypt] = createSafeContext(
  "useDecrypt must be used within DecryptProvider",
);

/**
 * Once this wallet has signed a permit, decrypt new handles as they appear (e.g. a balance after a
 * transfer) without another click or signature. Before that, does nothing: decrypting is opt-in.
 * If something is still locked once the queue is idle, it tries once more for the same set of handles.
 */
export function useAutoReveal(contractAddress, handles) {
  const { reveal, unlocked, values, pending } = useDecrypt();
  const list = handles.filter(Boolean);
  const key = list.join(",");
  const missing = list.some((h) => !values.has(h));
  const tries = useRef({ key: null, count: 0 });
  useEffect(() => {
    if (!unlocked || !missing || pending) return;
    if (tries.current.key !== key) tries.current = { key, count: 0 };
    if (tries.current.count >= 2) return; // don't loop on a value this wallet may not read
    tries.current.count++;
    reveal(contractAddress, list);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, unlocked, missing, pending]);
}
