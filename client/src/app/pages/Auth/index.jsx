// Import Dependencies
import { Link } from "react-router";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";
import PropTypes from "prop-types";
import clsx from "clsx";

// Local Imports
import { WalletAvatar } from "components/web3/WalletAvatar";
import Logo from "assets/appLogo.svg?react";
import { Button, Card, InputErrorMsg } from "components/ui";
import { useAuthContext } from "app/contexts/auth/context";
import { Page } from "components/shared/Page";
import { targetChain } from "configs/chains.config";
import { shortAddress } from "lib/format";

// ----------------------------------------------------------------------

// Wallet sign-in: connect a wallet, then sign one free message (Sign-In with Ethereum).
export default function SignIn() {
  const { status, signIn, errorMessage } = useAuthContext();

  return (
    <Page title="Sign in">
      <main className="gate min-h-100vh grid w-full grow grid-cols-1 place-items-center">
        <div className="w-full max-w-[26rem] p-4 sm:px-5">
          <div className="text-center">
            <Logo className="text-primary-600 dark:text-primary-400 mx-auto size-16" />
            <div className="mt-4">
              <h2 className="dark:text-dark-100 text-2xl font-semibold text-gray-600">
                Welcome to BNB Privacy
              </h2>
              <p className="dark:text-dark-300 text-gray-400">
                Sign in with your wallet to continue
              </p>
            </div>
          </div>
          <Card className="mt-5 rounded-lg p-5 lg:p-7">
            <ConnectButton.Custom>
              {({
                account,
                chain,
                openConnectModal,
                openAccountModal,
                openChainModal,
                mounted,
              }) => {
                const connected = mounted && account && chain;
                return (
                  <div className="space-y-5">
                    <Step
                      n={1}
                      done={Boolean(connected)}
                      title="Connect your wallet"
                      description="MetaMask, WalletConnect or any browser wallet"
                    >
                      {!connected ? (
                        <Button
                          color="primary"
                          className="mt-3 w-full gap-2"
                          onClick={openConnectModal}
                        >
                          <WalletIcon className="size-5" />
                          <span>Connect Wallet</span>
                        </Button>
                      ) : (
                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            data-testid="rk-account-button"
                            onClick={openAccountModal}
                            className="dark:border-dark-500 dark:hover:bg-dark-600 dark:focus:bg-dark-600 flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg border border-gray-200 px-3 py-2 text-start outline-hidden transition-colors hover:bg-gray-100 focus:bg-gray-100"
                          >
                            <WalletAvatar
                              size={8}
                              address={account.address}
                              iconClassName="size-4.5"
                            />
                            <div className="min-w-0">
                              <p className="dark:text-dark-100 truncate font-medium text-gray-800">
                                {shortAddress(account.address)}
                              </p>
                              <p className="dark:text-dark-300 truncate text-xs text-gray-400">
                                {account.displayBalance ?? chain.name}
                              </p>
                            </div>
                          </button>
                          {chain.unsupported && (
                            <Button
                              color="warning"
                              variant="soft"
                              className="h-9 gap-1.5 px-3 text-xs"
                              onClick={openChainModal}
                            >
                              <ExclamationTriangleIcon className="size-4" />
                              <span>Wrong network</span>
                            </Button>
                          )}
                        </div>
                      )}
                    </Step>

                    <Step
                      n={2}
                      done={status === "authenticated"}
                      title="Sign in"
                      description="One free signature. No transaction, no gas."
                    >
                      <Button
                        color="primary"
                        className="mt-3 w-full"
                        onClick={signIn}
                        disabled={!connected || status === "signing"}
                        data-testid="sign-in"
                      >
                        {status === "signing"
                          ? "Waiting for your wallet…"
                          : "Sign in"}
                      </Button>
                      {status === "signing" && (
                        <p className="dark:text-dark-300 mt-2 text-xs text-gray-400">
                          Check your wallet: sign the message to sign in.
                        </p>
                      )}
                      <InputErrorMsg
                        when={errorMessage}
                        className="error block"
                      >
                        {errorMessage}
                      </InputErrorMsg>
                    </Step>
                  </div>
                );
              }}
            </ConnectButton.Custom>

            <div className="my-7 flex items-center space-x-3 text-xs">
              <div className="dark:bg-dark-500 h-px flex-1 bg-gray-200"></div>
              <p>OR</p>
              <div className="dark:bg-dark-500 h-px flex-1 bg-gray-200"></div>
            </div>
            <div className="text-xs-plus text-center">
              <p className="line-clamp-1">
                <span>Just looking around?</span>{" "}
                <Link
                  className="text-primary-600 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-600 transition-colors"
                  to="/dashboards/home"
                >
                  Back to home
                </Link>
              </p>
            </div>
          </Card>
          <div className="dark:text-dark-300 mt-8 flex justify-center text-xs text-gray-400">
            <span>{targetChain.name}</span>
            <div className="dark:bg-dark-500 mx-2.5 my-0.5 w-px bg-gray-200"></div>
            <span>Amounts encrypted with Zama FHE</span>
          </div>
        </div>
      </main>
    </Page>
  );
}

function Step({ n, done, title, description, children }) {
  return (
    <div className="flex gap-3">
      <div
        className={clsx(
          "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
          done
            ? "bg-success/10 text-success dark:bg-success-light/10 dark:text-success-light"
            : "bg-primary-600/10 text-primary-600 dark:bg-primary-400/10 dark:text-primary-400",
        )}
      >
        {done ? <CheckCircleIcon className="size-5" /> : n}
      </div>
      <div className="min-w-0 flex-1">
        <p className="dark:text-dark-100 font-medium text-gray-800">{title}</p>
        <p className="dark:text-dark-300 text-xs text-gray-400">
          {description}
        </p>
        {children}
      </div>
    </div>
  );
}

Step.propTypes = {
  n: PropTypes.number,
  done: PropTypes.bool,
  title: PropTypes.string,
  description: PropTypes.string,
  children: PropTypes.node,
};
