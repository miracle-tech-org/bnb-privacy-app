import { useAccount, useReadContract } from "wagmi";

import { targetChain } from "configs/chains.config";
import { TOKEN, tokenAbi } from "configs/contracts.config";
import { useAutoReveal } from "app/contexts/decrypt/context";

/** The connected wallet's encrypted cUSD balance handle; decrypted again by itself once unlocked. */
export function useTokenBalance() {
  const { address } = useAccount();
  const balance = useReadContract({
    address: TOKEN,
    abi: tokenAbi,
    functionName: "balanceOf",
    args: [address],
    chainId: targetChain.id,
    query: { enabled: Boolean(address) },
  });
  useAutoReveal(TOKEN, [balance.data]);
  return balance;
}
