// Import Dependencies
import {
  Popover,
  PopoverButton,
  PopoverPanel,
  Transition,
} from "@headlessui/react";
import {
  ArrowLeftStartOnRectangleIcon,
  Cog6ToothIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";
import { TbCoins, TbUser } from "react-icons/tb";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Link } from "react-router";
import { useDisconnect } from "wagmi";
import PropTypes from "prop-types";
import clsx from "clsx";

// Local Imports
import { WalletAvatar } from "components/web3/WalletAvatar";
import { Avatar, AvatarDot, Button } from "components/ui";
import { CopyAddress } from "components/web3/CopyAddress";
import { useAuthContext } from "app/contexts/auth/context";
import { shortAddress } from "lib/format";

// ----------------------------------------------------------------------

const links = [
  {
    id: "1",
    title: "Profile",
    description: "Your name and session",
    to: "/settings/general",
    Icon: TbUser,
    color: "warning",
  },
  {
    id: "2",
    title: "Wallet",
    description: "Private cUSD and gas",
    to: "/dashboards/wallet",
    Icon: WalletIcon,
    color: "info",
  },
  {
    id: "3",
    title: "My pay",
    description: "Your salary and payslips",
    to: "/payroll/my-pay",
    Icon: TbCoins,
    color: "secondary",
  },
  {
    id: "4",
    title: "Settings",
    description: "Theme and layout",
    to: "/settings/appearance",
    Icon: Cog6ToothIcon,
    color: "success",
  },
];

/**
 * The header's profile menu, for a wallet. Not connected: a "Connect Wallet" button (RainbowKit's modal).
 * Connected: the template's profile popover, with the address, balance and a sign-out.
 */
export function WalletProfile({ compact = false, anchor = "bottom end" }) {
  return (
    <ConnectButton.Custom>
      {({ account, chain, openConnectModal, openChainModal, mounted }) => {
        if (!mounted) return <div className="size-9" aria-hidden="true" />;

        if (!account || !chain)
          return (
            <Button
              color="primary"
              onClick={openConnectModal}
              isIcon={compact}
              className={clsx(compact ? "size-9 rounded-full" : "h-9 gap-2")}
              title="Connect Wallet"
            >
              <WalletIcon className="size-5" />
              <span className={clsx(compact && "sr-only")}>Connect Wallet</span>
            </Button>
          );

        if (chain.unsupported)
          return (
            <Button
              color="error"
              onClick={openChainModal}
              isIcon={compact}
              className={clsx(compact ? "size-9 rounded-full" : "h-9 gap-2")}
              title="Wrong network"
            >
              <span className={clsx(compact && "sr-only")}>Wrong network</span>
            </Button>
          );

        return (
          <ProfileMenu account={account} compact={compact} anchor={anchor} />
        );
      }}
    </ConnectButton.Custom>
  );
}

WalletProfile.propTypes = {
  compact: PropTypes.bool,
  anchor: PropTypes.string,
};

function ProfileMenu({ account, compact, anchor }) {
  const { user, isAuthenticated, logout } = useAuthContext();
  const { disconnect } = useDisconnect();
  const name = user?.displayName || shortAddress(account.address);

  return (
    <Popover className="relative flex">
      <PopoverButton
        data-testid="rk-account-button"
        className="flex cursor-pointer items-center gap-2 rounded-full outline-hidden"
      >
        <WalletAvatar
          size={9}
          address={account.address}
          name={user?.displayName}
          indicator={
            <AvatarDot
              color={isAuthenticated ? "success" : "warning"}
              className="-m-0.5 size-3 ltr:right-0 rtl:left-0"
            />
          }
        />
        <span
          className={clsx(
            "text-xs-plus dark:text-dark-100 font-medium text-gray-800",
            compact ? "sr-only" : "max-sm:hidden",
          )}
        >
          {shortAddress(account.address)}
        </span>
      </PopoverButton>
      <Transition
        enter="duration-200 ease-out"
        enterFrom="translate-y-2 opacity-0"
        enterTo="translate-y-0 opacity-100"
        leave="duration-200 ease-out"
        leaveFrom="translate-y-0 opacity-100"
        leaveTo="translate-y-2 opacity-0"
      >
        <PopoverPanel
          anchor={{ to: anchor, gap: 12 }}
          className="border-gray-150 shadow-soft dark:border-dark-600 dark:bg-dark-700 z-70 flex w-64 flex-col rounded-lg border bg-white transition dark:shadow-none"
        >
          {({ close }) => (
            <>
              <div className="dark:bg-dark-800 flex items-center gap-4 rounded-t-lg bg-gray-100 px-4 py-5">
                <WalletAvatar
                  size={14}
                  address={account.address}
                  name={user?.displayName}
                  iconClassName="size-7"
                />
                <div className="min-w-0">
                  <Link
                    className="hover:text-primary-600 focus:text-primary-600 dark:text-dark-100 dark:hover:text-primary-400 dark:focus:text-primary-400 block truncate text-base font-medium text-gray-700"
                    to="/settings/general"
                    onClick={close}
                  >
                    {name}
                  </Link>
                  <CopyAddress
                    value={account.address}
                    className="dark:text-dark-300 mt-0.5 text-xs text-gray-400"
                  />
                  {account.displayBalance && (
                    <p className="dark:text-dark-300 mt-0.5 text-xs text-gray-400">
                      {account.displayBalance}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col pt-2 pb-5">
                {links.map((link) => (
                  <Link
                    key={link.id}
                    to={link.to}
                    onClick={close}
                    className="group dark:hover:bg-dark-600 dark:focus:bg-dark-600 flex items-center gap-3 px-4 py-2 tracking-wide outline-hidden transition-all hover:bg-gray-100 focus:bg-gray-100"
                  >
                    <Avatar
                      size={8}
                      initialColor={link.color}
                      classNames={{ display: "rounded-lg" }}
                    >
                      <link.Icon className="size-4.5" />
                    </Avatar>
                    <div>
                      <h2 className="group-hover:text-primary-600 group-focus:text-primary-600 dark:text-dark-100 dark:group-hover:text-primary-400 dark:group-focus:text-primary-400 font-medium text-gray-800 transition-colors">
                        {link.title}
                      </h2>
                      <div className="dark:text-dark-300 truncate text-xs text-gray-400">
                        {link.description}
                      </div>
                    </div>
                  </Link>
                ))}
                <div className="px-4 pt-4">
                  <Button
                    className="w-full gap-2"
                    onClick={() => {
                      logout();
                      disconnect();
                      close();
                    }}
                  >
                    <ArrowLeftStartOnRectangleIcon className="size-4.5" />
                    <span>Disconnect</span>
                  </Button>
                </div>
              </div>
            </>
          )}
        </PopoverPanel>
      </Transition>
    </Popover>
  );
}

ProfileMenu.propTypes = {
  account: PropTypes.object,
  compact: PropTypes.bool,
  anchor: PropTypes.string,
};
