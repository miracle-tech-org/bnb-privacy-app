import { createSafeContext } from "utils/createSafeContext";

export const [TxContext, useTx] = createSafeContext(
  "useTx must be used within TxProvider",
);
