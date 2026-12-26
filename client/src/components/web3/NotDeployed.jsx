// Local Imports
import { Page } from "components/shared/Page";
import { Card } from "components/ui";
import { isLocal, targetChain } from "configs/chains.config";
import Logo from "assets/appLogo.svg?react";

// ----------------------------------------------------------------------

/** Shown instead of a payroll page when the contracts are not on the chain the app reads from. */
export function NotDeployed() {
  return (
    <Page title="Contracts not found">
      <main className="min-h-100vh grid w-full grow grid-cols-1 place-items-center">
        <div className="w-full max-w-[34rem] p-4 sm:px-5">
          <Card className="rounded-lg p-5 lg:p-7" data-testid="not-deployed">
            <Logo className="text-primary-600 dark:text-primary-400 mx-auto size-14" />
            <h2 className="dark:text-dark-100 mt-4 text-center text-xl font-semibold text-gray-800">
              Contracts not found on {targetChain.name}
            </h2>
            <div className="mt-4 space-y-3 text-sm">
              {isLocal ? (
                <>
                  <p>
                    The local chain has no BNB Privacy contracts. This happens
                    after <code>npm run chain</code> is restarted: a new chain
                    starts empty.
                  </p>
                  <p>
                    Deploy them with <code>npm run contracts:deploy:local</code>
                    . This page continues by itself once they are there. In
                    MetaMask, also clear the old chain&apos;s history: Settings
                    → Advanced → Clear activity tab data.
                  </p>
                </>
              ) : (
                <p>
                  No contract addresses for {targetChain.name}. Deploy first
                  (see README), then run <code>npm run sync-abi</code>.
                </p>
              )}
            </div>
          </Card>
        </div>
      </main>
    </Page>
  );
}
