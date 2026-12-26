// Reads contract events from `fromBlock` to the latest block in chunks.
// Only a fallback for when the API (which indexes these events) is offline. Free public RPCs cap
// eth_getLogs ranges (PublicNode: 10,000 blocks on some backends), so chunks stay well under that.
// Chunks run a few at a time and come back in block order.

const CHUNK = 5_000n;
const PARALLEL = 4;

export async function getContractEventsChunked(
  publicClient,
  params,
  fromBlock,
) {
  const latest = await publicClient.getBlockNumber({ cacheTime: 0 });
  const ranges = [];
  for (let start = fromBlock; start <= latest; start += CHUNK) {
    const end = start + CHUNK - 1n;
    ranges.push([start, end < latest ? end : latest]);
  }

  const results = new Array(ranges.length);
  let next = 0;
  async function worker() {
    while (next < ranges.length) {
      const i = next++;
      const [from, to] = ranges[i];
      results[i] = await publicClient.getContractEvents({
        ...params,
        fromBlock: from,
        toBlock: to,
      });
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(PARALLEL, ranges.length) }, worker),
  );
  return results.flat();
}
