// Import Dependencies
import {
  GlobeAltIcon,
  UserIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAccount, useDisconnect } from "wagmi";

// Local Imports
import { WalletAvatar } from "components/web3/WalletAvatar";
import { Avatar, Badge, Button, Input } from "components/ui";
import { useAuthContext } from "app/contexts/auth/context";
import { targetChain } from "configs/chains.config";
import { PAYROLL, TOKEN } from "configs/contracts.config";
import { friendlyError } from "lib/errors";
import { CopyAddress } from "components/web3/CopyAddress";

// ----------------------------------------------------------------------

export default function General() {
  const { user, updateProfile, logout } = useAuthContext();
  const { connector, chain } = useAccount();
  const { disconnect } = useDisconnect();
  const [name, setName] = useState(user?.displayName ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => setName(user?.displayName ?? ""), [user?.displayName]);

  const changed = name.trim() !== (user?.displayName ?? "");

  async function save() {
    setSaving(true);
    try {
      await updateProfile(name.trim());
      toast.success("Profile saved");
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full max-w-3xl 2xl:max-w-5xl">
      <h5 className="dark:text-dark-50 text-lg font-medium text-gray-800">
        General
      </h5>
      <p className="dark:text-dark-200 mt-0.5 text-sm text-balance text-gray-500">
        Your profile and wallet session.
      </p>
      <div className="dark:bg-dark-500 my-5 h-px bg-gray-200" />
      <div className="mt-4 flex flex-col space-y-1.5">
        <span className="dark:text-dark-100 text-base font-medium text-gray-800">
          Avatar
        </span>
        <WalletAvatar
          size={20}
          address={user?.address}
          name={user?.displayName}
          iconClassName="size-10"
          classNames={{
            root: "rounded-xl ring-primary-600 ring-offset-[3px] ring-offset-white transition-all hover:ring-3 dark:ring-primary-500 dark:ring-offset-dark-700",
            display: "rounded-xl text-2xl",
          }}
        />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 [&_.prefix]:pointer-events-none">
        <Input
          placeholder="Enter display name"
          label="Display name"
          className="rounded-xl"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          description="Shown in the header. Stored by the app server, not on-chain."
          prefix={<UserIcon className="size-4.5" />}
        />
        <Input
          label="Wallet address"
          className="rounded-xl font-mono"
          value={user?.address ?? ""}
          readOnly
          prefix={<WalletIcon className="size-4.5" />}
        />
        <Input
          label="Network"
          className="rounded-xl"
          value={chain?.name ?? targetChain.name}
          readOnly
          prefix={<GlobeAltIcon className="size-4.5" />}
        />
      </div>
      <div className="dark:bg-dark-500 my-7 h-px bg-gray-200" />
      <div>
        <div>
          <p className="dark:text-dark-100 text-base font-medium text-gray-800">
            Linked Wallet
          </p>
          <p className="mt-0.5">
            You signed in with this wallet (Sign-In with Ethereum). The session
            is kept in this browser for 7 days.
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between space-x-2">
          <div className="flex min-w-0 items-center space-x-4">
            <Avatar
              size={12}
              initialColor="primary"
              classNames={{ display: "rounded-xl" }}
            >
              {connector?.icon ? (
                <img className="size-7" src={connector.icon} alt="" />
              ) : (
                <WalletIcon className="size-6" />
              )}
            </Avatar>
            <div className="min-w-0">
              <p className="dark:text-dark-100 flex items-center gap-2 truncate font-medium text-gray-800">
                {connector?.name ?? "Wallet"}
                <Badge color="success" variant="soft" className="rounded-full">
                  Signed in
                </Badge>
              </p>
              <CopyAddress value={user?.address} className="text-xs" />
            </div>
          </div>
          <Button
            className="text-xs-plus h-8 rounded-full px-3"
            variant="outlined"
            onClick={() => {
              logout();
              disconnect();
            }}
          >
            Disconnect
          </Button>
        </div>
      </div>
      <div className="dark:bg-dark-500 my-7 h-px bg-gray-200" />
      <div>
        <p className="dark:text-dark-100 text-base font-medium text-gray-800">
          Contracts
        </p>
        <p className="mt-0.5">The two contracts this app talks to.</p>
        <div className="mt-4 space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Confidential token (cUSD)</span>
            <CopyAddress value={TOKEN} className="text-xs" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Confidential payroll</span>
            <CopyAddress value={PAYROLL} className="text-xs" />
          </div>
        </div>
      </div>
      <div className="mt-8 flex justify-end space-x-3">
        <Button
          className="min-w-[7rem]"
          disabled={!changed || saving}
          onClick={() => setName(user?.displayName ?? "")}
        >
          Cancel
        </Button>
        <Button
          className="min-w-[7rem]"
          color="primary"
          disabled={!changed || saving}
          onClick={save}
        >
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}
