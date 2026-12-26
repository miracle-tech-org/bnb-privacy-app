// Import Dependencies
import PropTypes from "prop-types";
import { Link } from "react-router";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import {
  BriefcaseIcon,
  ShareIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";

// Local Imports
import NoPayrollIcon from "assets/icons/no-payroll.svg?react";
import { Page } from "components/shared/Page";
import { Card } from "components/ui";
import { CopyAddress } from "components/web3/CopyAddress";
import { DecryptNotice, RevealButton } from "components/web3/RevealButton";
import { Secret } from "components/web3/Secret";
import { useAutoReveal, useDecrypt } from "app/contexts/decrypt/context";
import { PAYROLL, TOKEN } from "configs/contracts.config";
import { JobCard } from "./JobCard";
import { payroll, token } from "../shared";

// ----------------------------------------------------------------------

export default function MyPay() {
  const { address } = useAccount();
  return (
    <Page title="My pay">
      <EmployeeHome key={address} address={address} />
    </Page>
  );
}

function EmployeeHome({ address }) {
  const { reveal } = useDecrypt();
  const ids = useReadContract({
    ...payroll,
    functionName: "companiesEmploying",
    args: [address],
  });
  const list = ids.data ?? [];
  const companies = useReadContracts({
    contracts: list.map((id) => ({
      ...payroll,
      functionName: "getCompany",
      args: [id],
    })),
  });
  const jobs = useReadContracts({
    contracts: list.map((id) => ({
      ...payroll,
      functionName: "getEmployee",
      args: [id, address],
    })),
  });
  const balance = useReadContract({
    ...token,
    functionName: "balanceOf",
    args: [address],
  });
  useAutoReveal(
    PAYROLL,
    (jobs.data ?? []).flatMap((j) => [j.result?.salary, j.result?.lastPayslip]),
  );
  useAutoReveal(TOKEN, [balance.data]);

  const rows = list.map((id, i) => ({
    id,
    company: companies.data?.[i]?.result,
    job: jobs.data?.[i]?.result,
  }));

  async function revealAll() {
    const handles = rows.flatMap((r) => [r.job?.salary, r.job?.lastPayslip]);
    const ok = await reveal(PAYROLL, handles);
    if (ok) await reveal(TOKEN, [balance.data]);
  }

  return (
    <div className="transition-content mt-5 grid grid-cols-12 gap-4 px-(--margin-x) pb-8 sm:gap-5 lg:mt-6 lg:gap-6">
      <div className="col-span-12 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="dark:text-dark-50 truncate text-xl font-medium text-gray-800 lg:text-2xl">
            My pay
          </h2>
          <p className="text-xs-plus dark:text-dark-300 mt-0.5 text-gray-400">
            Only you and your employer can decrypt your salary. Co-workers,
            auditors and the public can&apos;t.
          </p>
        </div>
        <RevealButton
          onReveal={revealAll}
          label="Reveal my pay"
          ready={
            Boolean(balance.data) && !ids.isLoading && rows.every((r) => r.job)
          }
          loadError={balance.isError || ids.isError || jobs.isError}
          onRetry={() =>
            Promise.all([balance.refetch(), ids.refetch(), jobs.refetch()])
          }
        />
      </div>
      <DecryptNotice />

      <div className="col-span-12 space-y-4 sm:space-y-5 lg:col-span-8 lg:space-y-6">
        {!rows.length && !ids.isLoading && <NotEmployed address={address} />}
        {rows.map((r) => (
          <JobCard key={String(r.id)} {...r} address={address} />
        ))}
      </div>

      <div className="col-span-12 space-y-4 sm:space-y-5 lg:col-span-4 lg:space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-1 lg:gap-6">
          <Card className="p-3 lg:p-4">
            <div className="flex justify-between gap-1">
              <p className="dark:text-dark-100 text-xl font-semibold text-gray-800">
                <Secret handle={balance.data} testId="my-balance" />
              </p>
              <WalletIcon className="this:primary text-this dark:text-this-light size-5" />
            </div>
            <p className="text-xs-plus mt-1">Wallet balance</p>
            <Link
              to="/dashboards/wallet"
              className="text-xs-plus text-primary-600 hover:text-primary-600/70 dark:text-primary-400 dark:hover:text-primary-400/70 mt-2 inline-block border-b border-dotted border-current pb-0.5 font-medium outline-hidden transition-colors duration-300"
            >
              Send or manage
            </Link>
          </Card>
          <Card className="p-3 lg:p-4">
            <div className="flex justify-between gap-1">
              <p className="dark:text-dark-100 text-xl font-semibold text-gray-800">
                {rows.filter((r) => r.job?.active).length}
              </p>
              <BriefcaseIcon className="this:success text-this dark:text-this-light size-5" />
            </div>
            <p className="text-xs-plus mt-1">Employers</p>
            <p className="dark:text-dark-300 mt-2 text-xs text-gray-400">
              Public: who employs you is on-chain
            </p>
          </Card>
        </div>
        <ShareAddress address={address} />
      </div>
    </div>
  );
}

EmployeeHome.propTypes = {
  address: PropTypes.string,
};

function NotEmployed({ address }) {
  return (
    <Card className="px-4 py-8 text-center sm:px-5">
      <div className="this:primary bg-this/10 dark:bg-this-light/15 mx-auto flex size-24 items-center justify-center rounded-3xl">
        <NoPayrollIcon className="size-16" aria-hidden="true" />
      </div>
      <h3 className="dark:text-dark-100 mt-5 text-lg font-medium text-gray-800">
        You are not on a payroll yet
      </h3>
      <p className="mx-auto mt-1 max-w-sm">
        Share your wallet address with your employer. Your salary appears here
        as soon as they add you.
      </p>
      <CopyAddress
        value={address}
        full
        className="text-xs-plus mx-auto mt-4 w-fit"
      />
    </Card>
  );
}

NotEmployed.propTypes = {
  address: PropTypes.string,
};

function ShareAddress({ address }) {
  return (
    <Card className="px-4 pb-4 sm:px-5">
      <div className="flex items-center justify-between py-3">
        <h2 className="dark:text-dark-100 font-medium tracking-wide text-gray-800">
          Get Paid
        </h2>
        <ShareIcon className="size-4.5" />
      </div>
      <p>Give this address to an employer that pays with BNB Privacy.</p>
      <div className="dark:bg-dark-800 mt-3 rounded-lg bg-gray-100 px-3 py-2">
        <CopyAddress
          value={address}
          full
          className="dark:text-dark-100 text-xs text-gray-800"
        />
      </div>
    </Card>
  );
}

ShareAddress.propTypes = {
  address: PropTypes.string,
};
