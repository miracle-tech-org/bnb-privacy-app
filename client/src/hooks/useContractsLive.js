import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";

import { targetChain } from "configs/chains.config";
import { PAYROLL, TOKEN, isDeployed } from "configs/contracts.config";

/**
 * Checks that the contracts really exist on the chain the app reads from. A local chain that was restarted
 * without redeploying keeps the old addresses but has no code there: every read would fail and the page
 * would wait forever. Returns true / false, or undefined while checking.
 */
export function useContractsLive() {
  const publicClient = usePublicClient({ chainId: targetChain.id });
  const { data } = useQuery({
    queryKey: ["contracts-live", targetChain.id, TOKEN, PAYROLL],
    enabled: Boolean(isDeployed && publicClient),
    queryFn: async () => {
      const codes = await Promise.all(
        [TOKEN, PAYROLL].map((address) => publicClient.getCode({ address })),
      );
      return codes.every((c) => c && c !== "0x");
    },
    // Re-check while missing (e.g. until the deploy finishes); rarely once found
    refetchInterval: (q) => (q.state.data === false ? 3000 : 60_000),
    retry: 1,
  });
  return data;
}
