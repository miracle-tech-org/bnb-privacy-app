// Import Dependencies
import clsx from "clsx";
import { Link } from "react-router";

// Local Imports
import { Button, Card } from "components/ui";
import { useAuthContext } from "app/contexts/auth/context";
import { useBreakpointsContext } from "app/contexts/breakpoint/context";
import Authorize from "assets/illustrations/authorize.svg?react";
import { useThemeContext } from "app/contexts/theme/context";

// ----------------------------------------------------------------------

export function Welcome() {
  const { smAndUp } = useBreakpointsContext();
  const { user } = useAuthContext();
  const { primaryColorScheme: primary, darkColorScheme: dark } =
    useThemeContext();

  return (
    <Card
      className={clsx(
        smAndUp && "via-amber-500",
        "mt-12 flex h-full flex-col bg-linear-to-l from-amber-400 to-orange-600 p-5 sm:mt-0 sm:flex-row",
      )}
    >
      <div className="flex justify-center sm:order-last">
        <Authorize
          className="-mt-16 h-40 sm:mt-0 lg:h-44"
          style={{ "--primary": primary[500], "--dark": dark[700] }}
        />
      </div>

      <div className="mt-2 flex-1 pt-2 text-center text-white sm:mt-0 sm:text-start">
        <p className="text-xs-plus font-medium tracking-wider text-white/80 uppercase">
          Confidential payroll on BNB Chain
        </p>
        <h3 className="mt-2 text-xl">
          {user?.displayName ? (
            <>
              Welcome Back,{" "}
              <span className="font-semibold">{user.displayName}</span>
            </>
          ) : (
            <>
              Welcome to <span className="font-semibold">BNB Privacy</span>
            </>
          )}
        </h3>
        <p className="mt-2 max-w-xl leading-relaxed">
          Pay your team on-chain and keep every salary private. Amounts are
          encrypted with Zama&apos;s FHE: the contract adds, checks and pays
          numbers it never sees, and each person decrypts only what is theirs.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
          <Button
            component={Link}
            to="/payroll/employer"
            unstyled
            className="rounded-lg bg-white/90 px-5 py-2.5 text-gray-900 hover:bg-white/70 focus:bg-white/70"
          >
            Start as an employer
          </Button>
          <Button
            component={Link}
            to="/payroll/my-pay"
            unstyled
            className="rounded-lg border border-white/20 bg-white/15 px-5 py-2.5 text-white hover:bg-white/25 focus:bg-white/25"
          >
            I&apos;m an employee
          </Button>
        </div>
      </div>
    </Card>
  );
}
