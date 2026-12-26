// Import Dependencies
import PropTypes from "prop-types";
import { useAccount, useReadContract, useReadContracts } from "wagmi";

// Local Imports
import NoAuditIcon from "assets/icons/no-audit.svg?react";
import { Page } from "components/shared/Page";
import { Card } from "components/ui";
import { CopyAddress } from "components/web3/CopyAddress";
import { DecryptNotice, RevealButton } from "components/web3/RevealButton";
import { useAutoReveal, useDecrypt } from "app/contexts/decrypt/context";
import { PAYROLL } from "configs/contracts.config";
import { AuditedCompany } from "./AuditedCompany";
import { payroll } from "../shared";

// ----------------------------------------------------------------------

export default function Audit() {
  const { address } = useAccount();
  return (
    <Page title="Audit">
      <AuditorHome key={address} address={address} />
    </Page>
  );
}

function AuditorHome({ address }) {
  const { reveal } = useDecrypt();
  const ids = useReadContract({
    ...payroll,
    functionName: "companiesAudited",
    args: [address],
  });
  const list = [...new Set((ids.data ?? []).map(String))].map(BigInt);
  const companies = useReadContracts({
    contracts: list.map((id) => ({
      ...payroll,
      functionName: "getCompany",
      args: [id],
    })),
  });
  const totals = useReadContracts({
    contracts: list.map((id) => ({
      ...payroll,
      functionName: "getTotals",
      args: [id],
    })),
  });
  useAutoReveal(
    PAYROLL,
    (totals.data ?? []).flatMap((t) => t.result ?? []),
  );

  // Only companies where this wallet is still the auditor
  const rows = list
    .map((id, i) => ({
      id,
      company: companies.data?.[i]?.result,
      totals: totals.data?.[i]?.result,
    }))
    .filter(
      (r) =>
        r.company && r.company.auditor.toLowerCase() === address.toLowerCase(),
    );
  const loading =
    ids.isLoading ||
    (list.length > 0 && (companies.isLoading || totals.isLoading));
  const loadError = ids.isError || companies.isError || totals.isError;

  return (
    <div className="transition-content mt-5 grid grid-cols-12 gap-4 px-(--margin-x) pb-8 sm:gap-5 lg:mt-6 lg:gap-6">
      <div className="col-span-12 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="dark:text-dark-50 truncate text-xl font-medium text-gray-800 lg:text-2xl">
            Audit
          </h2>
          <p className="text-xs-plus dark:text-dark-300 mt-0.5 text-gray-400">
            Verify payroll totals. Individual salaries stay private, even from
            you: the contract enforces it, not this website.
          </p>
        </div>
        {/* Nothing to reveal until a company names this wallet as its auditor */}
        {(rows.length > 0 || loading || loadError) && (
          <RevealButton
            onReveal={() =>
              reveal(
                PAYROLL,
                rows.flatMap((r) => r.totals ?? []),
              )
            }
            label="Reveal totals"
            ready={rows.length > 0 && rows.every((r) => r.totals)}
            loadError={loadError}
            onRetry={() =>
              Promise.all([
                ids.refetch(),
                companies.refetch(),
                totals.refetch(),
              ])
            }
          />
        )}
      </div>
      <DecryptNotice />

      {!rows.length && !loading && !loadError && (
        <NothingToAudit address={address} />
      )}

      {rows.map((r) => (
        <AuditedCompany key={String(r.id)} {...r} />
      ))}
    </div>
  );
}

AuditorHome.propTypes = {
  address: PropTypes.string,
};

function NothingToAudit({ address }) {
  return (
    <Card className="col-span-12 px-4 py-8 text-center sm:px-5">
      <div className="this:info bg-this/10 dark:bg-this-light/15 mx-auto flex size-24 items-center justify-center rounded-3xl">
        <NoAuditIcon className="size-16" aria-hidden="true" />
      </div>
      <h3 className="dark:text-dark-100 mt-5 text-lg font-medium text-gray-800">
        No companies to audit
      </h3>
      <p className="mx-auto mt-1 max-w-sm">
        Ask the employer to set your address as their auditor:
      </p>
      <CopyAddress
        value={address}
        full
        className="text-xs-plus mx-auto mt-4 w-fit"
      />
    </Card>
  );
}

NothingToAudit.propTypes = {
  address: PropTypes.string,
};
