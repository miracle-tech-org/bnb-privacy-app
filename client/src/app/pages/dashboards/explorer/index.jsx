// Import Dependencies
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { isAddress, isHash } from "viem";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Page } from "components/shared/Page";
import { Button, Input } from "components/ui";
import { FormError } from "components/web3/SoftAlert";
import { PageHeader } from "./ui";
import { SectionCard } from "./ui";
import { isLocal, targetChain } from "configs/chains.config";
import { AddressDetail } from "./AddressDetail";
import { BlockDetail } from "./BlockDetail";
import { CONTRACTS } from "./decode";
import { Latest } from "./Latest";
import { TxDetail } from "./TxDetail";

// ----------------------------------------------------------------------

// A small block explorer for the local Hardhat chain (BscScan can't see a chain on your machine).
// It shows exactly what the public can see: addresses, methods, events, and encrypted handles, never amounts.
//   /dashboards/explorer                 latest transactions
//   /dashboards/explorer?tx=0x…          one transaction, decoded
//   /dashboards/explorer?address=0x…     an account or contract
//   /dashboards/explorer?block=123       one block

export default function Explorer() {
  const [params] = useSearchParams();
  const tx = params.get("tx");
  const address = params.get("address");
  const block = params.get("block");

  return (
    <Page title="Explorer">
      <div className="transition-content mt-5 grid grid-cols-12 gap-4 px-(--margin-x) pb-8 sm:gap-5 lg:mt-6 lg:gap-6">
        <PageHeader
          title="Explorer"
          subtitle={
            isLocal
              ? "Your local Hardhat chain, as the public sees it. Amounts only ever appear as encrypted handles."
              : `Network: ${targetChain.name}`
          }
          actions={isLocal && <SearchBox />}
        />
        {!isLocal ? (
          <TestnetLinks />
        ) : tx ? (
          <TxDetail hash={tx} />
        ) : address ? (
          <AddressDetail address={address} />
        ) : block ? (
          <BlockDetail number={block} />
        ) : (
          <Latest />
        )}
      </div>
    </Page>
  );
}

function SearchBox() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [error, setError] = useState(null);

  function submit(e) {
    e.preventDefault();
    const v = q.trim();
    if (isHash(v)) navigate(`/dashboards/explorer?tx=${v}`);
    else if (isAddress(v)) navigate(`/dashboards/explorer?address=${v}`);
    else if (/^\d+$/.test(v)) navigate(`/dashboards/explorer?block=${v}`);
    else return setError("Enter a tx hash, an address or a block number");
    setError(null);
    setQ("");
  }

  return (
    <form onSubmit={submit} className="w-full max-w-md">
      <div className="flex gap-2">
        <Input
          placeholder="Tx hash, address or block"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          prefix={<MagnifyingGlassIcon className="size-4.5" />}
          classNames={{ root: "flex-1" }}
        />
        <Button type="submit" color="primary">
          Search
        </Button>
      </div>
      <FormError>{error}</FormError>
    </form>
  );
}

function TestnetLinks() {
  return (
    <SectionCard title="Use BscScan on testnet" className="col-span-12">
      <p className="dark:text-dark-200 text-sm text-gray-600">
        On BSC testnet every transaction is public on testnet BscScan:
      </p>
      <ul className="mt-3 space-y-2 text-sm">
        {CONTRACTS.map((c) => (
          <li key={c.address}>
            <a
              href={`https://testnet.bscscan.com/address/${c.address}`}
              target="_blank"
              rel="noreferrer"
              className="text-primary-600 dark:text-primary-400 hover:underline"
            >
              {c.name} · <code className="font-mono text-xs">{c.address}</code>
            </a>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
