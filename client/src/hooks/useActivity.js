import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";

import { useAuthContext } from "app/contexts/auth/context";
import { api } from "lib/api";

/** The signed-in wallet's logged transactions (hashes and kinds only), newest first. */
export function useActivity() {
  const { address } = useAccount();
  const { isAuthenticated } = useAuthContext();
  return useQuery({
    queryKey: ["transactions", address],
    queryFn: () => api.listTransactions(address),
    enabled: Boolean(address && isAuthenticated),
  });
}
