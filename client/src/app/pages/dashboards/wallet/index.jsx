// Import Dependencies
import { useState } from "react";
import { useAccount } from "wagmi";

// Local Imports
import { Page } from "components/shared/Page";
import { DecryptNotice } from "components/web3/RevealButton";
import { Balance } from "./Balance";
import { SendMoney } from "./SendMoney";
import { GasCard } from "./GasCard";
import { PublicView } from "./PublicView";
import { ActivityTable } from "./ActivityTable";

// ----------------------------------------------------------------------

export default function Wallet() {
  const { address } = useAccount();
  // The last transfer, as the public sees it on-chain. Cleared when the account changes (key below).
  const [lastTransfer, setLastTransfer] = useState(null);

  return (
    <Page title="Wallet">
      <div
        key={address}
        className="transition-content mt-5 grid grid-cols-12 gap-4 px-(--margin-x) pb-8 sm:gap-5 lg:mt-6 lg:gap-6"
      >
        <DecryptNotice />
        <div className="col-span-12 space-y-4 sm:space-y-5 lg:col-span-8 lg:space-y-6">
          <Balance />
          {lastTransfer && <PublicView transfer={lastTransfer} />}
          <ActivityTable />
        </div>
        <div className="col-span-12 space-y-4 sm:space-y-5 lg:col-span-4 lg:space-y-6">
          <SendMoney onSent={setLastTransfer} />
          <GasCard />
        </div>
      </div>
    </Page>
  );
}
