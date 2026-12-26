// Import Dependencies
import { useState } from "react";
import { useAccount, useReadContract } from "wagmi";

// Local Imports
import { Page } from "components/shared/Page";
import { Skeleton } from "components/ui";
import { CompanyDashboard } from "./CompanyDashboard";
import { CreateCompany } from "./CreateCompany";
import { payroll } from "../shared";

// ----------------------------------------------------------------------

export default function Employer() {
  const { address } = useAccount();
  return (
    <Page title="Employer">
      <EmployerHome key={address} address={address} />
    </Page>
  );
}

function EmployerHome({ address }) {
  const owned = useReadContract({
    ...payroll,
    functionName: "companiesOwnedBy",
    args: [address],
  });
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const ids = owned.data ?? [];

  if (owned.isLoading) return <DashboardSkeleton />;

  if (!ids.length || creating)
    return (
      <CreateCompany
        onCreated={() => setCreating(false)}
        onCancel={ids.length ? () => setCreating(false) : null}
      />
    );

  const companyId = selected ?? ids[ids.length - 1];
  return (
    <CompanyDashboard
      key={String(companyId)}
      companyId={companyId}
      companyIds={ids}
      onSelect={setSelected}
      address={address}
      onNew={() => setCreating(true)}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="transition-content mt-5 grid grid-cols-12 gap-4 px-(--margin-x) pb-8 sm:gap-5 lg:mt-6 lg:gap-6">
      <Skeleton className="col-span-12 h-10 w-64 rounded-lg" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton
          key={i}
          className="col-span-6 h-44 rounded-lg lg:col-span-3"
        />
      ))}
      <Skeleton className="col-span-12 h-72 rounded-lg lg:col-span-8" />
      <Skeleton className="col-span-12 h-72 rounded-lg lg:col-span-4" />
    </div>
  );
}
