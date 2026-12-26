// Import Dependencies
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Transition,
} from "@headlessui/react";
import { EllipsisHorizontalIcon } from "@heroicons/react/20/solid";
import { GiftIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { Fragment } from "react";
import { Link } from "react-router";
import { useAccount } from "wagmi";

// Local Imports
import { Button } from "components/ui";
import { CopyAddress } from "components/web3/CopyAddress";
import { RevealButton } from "components/web3/RevealButton";
import { Secret } from "components/web3/Secret";
import { useDecrypt } from "app/contexts/decrypt/context";
import { useTx } from "app/contexts/tx/context";
import { isLocal, targetChain } from "configs/chains.config";
import { TOKEN, tokenAbi } from "configs/contracts.config";
import { useWrite } from "lib/wallet";
import { useTokenBalance } from "./useTokenBalance";

// ----------------------------------------------------------------------

const glassButton =
  "min-h-10 w-full flex-wrap gap-x-2 gap-y-0.5 rounded-lg border border-white/10 bg-white/20 px-3 py-2 text-center leading-snug text-white hover:bg-white/30 focus:bg-white/30 active:bg-white/25 disabled:opacity-60";

// The private cUSD balance, in the template's crypto balance card.
export function Balance() {
  const { address } = useAccount();
  const writeContractAsync = useWrite();
  const { run } = useTx();
  const { reveal, unlocked } = useDecrypt();
  const balance = useTokenBalance();

  async function claim() {
    await run({
      title: "Claim 10,000 test cUSD",
      action: "claim",
      send: () =>
        writeContractAsync({
          address: TOKEN,
          abi: tokenAbi,
          functionName: "claim",
          chainId: targetChain.id,
        }),
    });
  }

  return (
    <div
      data-testid="token-panel"
      className="rounded-lg bg-linear-to-br from-amber-500 to-orange-600 px-4 pb-4 text-white sm:px-5"
    >
      <div className="flex items-center justify-between py-3">
        <h2 className="text-sm-plus font-medium tracking-wide">
          Private cUSD Balance
        </h2>
        <ActionMenu />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:gap-6">
        <div className="min-w-0">
          <CopyAddress
            value={address}
            full
            className="w-11/12 text-xs text-white/80"
          />
          <div className="mt-3 text-3xl font-semibold">
            <Secret handle={balance.data} testId="token-balance" />
          </div>
          <p className="text-xs-plus mt-2 text-white/80">
            {targetChain.name}
            {isLocal && " · mock encryption"}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
          <div>
            <p className="text-white/90">Who can see it</p>
            <div className="mt-1 flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-full bg-black/20">
                <LockClosedIcon className="size-4" />
              </div>
              <p className="text-base font-medium">
                {unlocked ? "You, now" : "Only you"}
              </p>
            </div>
          </div>
          <div>
            <p className="text-white/90">Test faucet</p>
            <div className="mt-1 flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-full bg-black/20">
                <GiftIcon className="size-4" />
              </div>
              <p className="text-base font-medium">10,000 cUSD</p>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:gap-6">
        <RevealButton
          unstyled
          className={clsx(glassButton, "h-auto")}
          onReveal={() => reveal(TOKEN, [balance.data])}
          label="Decrypt my balance"
          testId="reveal-balance"
          ready={Boolean(balance.data)}
          loadError={balance.isError}
          onRetry={() => balance.refetch()}
        />
        <Button
          unstyled
          className={glassButton}
          onClick={claim}
          data-testid="claim"
        >
          Get 10,000 test cUSD
        </Button>
      </div>
    </div>
  );
}

function ActionMenu() {
  const items = [
    { label: "Run payroll", to: "/payroll/employer" },
    { label: "My pay", to: "/payroll/my-pay" },
    { label: "Explorer", to: "/dashboards/explorer" },
  ];
  return (
    <Menu
      as="div"
      className="relative inline-block text-left ltr:-mr-1.5 rtl:-ml-1.5"
    >
      <MenuButton
        as={Button}
        unstyled
        aria-label="More"
        className="size-8 rounded-full hover:bg-white/20 focus:bg-white/20 active:bg-white/25"
      >
        <EllipsisHorizontalIcon className="size-5" />
      </MenuButton>
      <Transition
        as={Fragment}
        enter="transition ease-out"
        enterFrom="opacity-0 translate-y-2"
        enterTo="opacity-100 translate-y-0"
        leave="transition ease-in"
        leaveFrom="opacity-100 translate-y-0"
        leaveTo="opacity-0 translate-y-2"
      >
        <MenuItems className="dark:border-dark-500 dark:bg-dark-700 dark:text-dark-200 absolute z-100 mt-1.5 min-w-[10rem] rounded-lg border border-gray-300 bg-white py-1 text-gray-600 shadow-lg shadow-gray-200/50 outline-hidden focus-visible:outline-hidden ltr:right-0 rtl:left-0 dark:shadow-none">
          {items.map((item) => (
            <MenuItem key={item.to}>
              {({ focus }) => (
                <Link
                  to={item.to}
                  className={clsx(
                    "flex h-9 w-full items-center px-3 tracking-wide outline-hidden transition-colors",
                    focus &&
                      "dark:bg-dark-600 dark:text-dark-100 bg-gray-100 text-gray-800",
                  )}
                >
                  <span>{item.label}</span>
                </Link>
              )}
            </MenuItem>
          ))}
        </MenuItems>
      </Transition>
    </Menu>
  );
}
