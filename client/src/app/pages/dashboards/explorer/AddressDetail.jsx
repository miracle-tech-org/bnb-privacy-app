// Import Dependencies
import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { formatEther } from "viem";

// Local Imports
import { SectionCard } from "./ui";
import { Failed, KeyValue, Loading, Row } from "./bits";
import {
  ADDRESS_SCAN_BLOCKS,
  chainId,
  contractAt,
  nameOf,
  symbol,
} from "./decode";
import { TxTable } from "./TxTable";

// ----------------------------------------------------------------------

export function AddressDetail({ address }) {
  const client = usePublicClient({ chainId });
  const q = useQuery({
    queryKey: ["explorer", "address", address.toLowerCase()],
    refetchInterval: 5000,
    queryFn: async () => {
      const [balance, nonce, code, head] = await Promise.all([
        client.getBalance({ address }),
        client.getTransactionCount({ address }),
        client.getCode({ address }),
        client.getBlockNumber(),
      ]);
      // Local chains are small: scan recent blocks for this address's transactions
      const lower = address.toLowerCase();
      const numbers = [];
      for (let n = head; n >= 0n && numbers.length < ADDRESS_SCAN_BLOCKS; n--)
        numbers.push(n);
      const txs = [];
      for (let i = 0; i < numbers.length; i += 50) {
        const blocks = await Promise.all(
          numbers
            .slice(i, i + 50)
            .map((n) =>
              client.getBlock({ blockNumber: n, includeTransactions: true }),
            ),
        );
        for (const b of blocks)
          for (const t of b.transactions)
            if (t.from.toLowerCase() === lower || t.to?.toLowerCase() === lower)
              txs.push({ ...t, timestamp: b.timestamp });
      }
      return {
        balance,
        nonce,
        isContract: Boolean(code && code !== "0x"),
        txs,
        scanned: numbers.length,
      };
    },
  });

  if (q.isError) return <Failed>Could not load this address.</Failed>;
  if (!q.data) return <Loading />;
  const { balance, nonce, isContract, txs, scanned } = q.data;
  const name = nameOf(address);

  return (
    <>
      <SectionCard
        title={`${isContract ? "Contract" : "Account"}${name ? `: ${name}` : ""}`}
        className="col-span-12"
      >
        <KeyValue>
          <Row label="Address">
            <code className="font-mono text-xs">{address}</code>
          </Row>
          <Row label="Balance">
            {formatEther(balance)} {symbol}
          </Row>
          {!isContract && <Row label="Transactions sent">{nonce}</Row>}
          {contractAt(address)?.name === "ConfidentialToken" && (
            <Row label="Token balances">
              <span className="text-xs text-gray-400">
                Encrypted per holder. Only each holder can decrypt their own.
              </span>
            </Row>
          )}
        </KeyValue>
      </SectionCard>
      <SectionCard
        title={`Transactions (${txs.length})`}
        description={`Last ${scanned} blocks.`}
        className="col-span-12"
      >
        <TxTable txs={txs} />
      </SectionCard>
    </>
  );
}
