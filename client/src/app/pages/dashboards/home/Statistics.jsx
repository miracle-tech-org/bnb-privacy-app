// Import Dependencies
import { useQuery } from "@tanstack/react-query";
import { useBlockNumber, useReadContract } from "wagmi";
import {
  BuildingOffice2Icon,
  CubeIcon,
  GlobeAltIcon,
  ServerStackIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import PropTypes from "prop-types";

// Local Imports
import { Card } from "components/ui";
import { isLocal, targetChain } from "configs/chains.config";
import { PAYROLL, isDeployed, payrollAbi } from "configs/contracts.config";
import { api } from "lib/api";

// ----------------------------------------------------------------------

function StatCard({ value, label, Icon, color, children }) {
  return (
    <Card className="p-3 lg:p-4">
      <div className="flex justify-between gap-1">
        <p className="dark:text-dark-100 truncate text-xl font-semibold text-gray-800">
          {value}
        </p>
        <Icon
          className={`this:${color} text-this dark:text-this-light size-5 shrink-0`}
        />
      </div>
      <p className="text-xs-plus mt-1">{label}</p>
      {children}
    </Card>
  );
}

StatCard.propTypes = {
  value: PropTypes.node,
  label: PropTypes.node,
  Icon: PropTypes.elementType,
  color: PropTypes.string,
  children: PropTypes.node,
};

// Live numbers, in the template's CRM analytics stat cards
export function Statistics() {
  const companies = useReadContract({
    address: PAYROLL,
    abi: payrollAbi,
    functionName: "companyCount",
    chainId: targetChain.id,
    query: { enabled: isDeployed },
  });
  const block = useBlockNumber({ chainId: targetChain.id, watch: true });
  const health = useQuery({
    queryKey: ["health"],
    queryFn: api.health,
    retry: 3,
    refetchInterval: (q) =>
      q.state.status === "error" || q.state.data?.db !== "connected"
        ? 5000
        : false,
  });

  const apiText = health.data
    ? `online (db ${health.data.db})`
    : health.isError
      ? "offline, retrying…"
      : "checking…";

  return (
    <div className="grid h-full grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5 lg:grid-cols-2 lg:gap-6">
      <StatCard
        value={companies.data === undefined ? "…" : String(companies.data)}
        label="Companies on-chain"
        Icon={BuildingOffice2Icon}
        color="primary"
      />
      <StatCard
        value={block.data === undefined ? "…" : `#${block.data}`}
        label="Latest block"
        Icon={CubeIcon}
        color="info"
      />
      <StatCard
        value={isLocal ? "Local" : "Testnet"}
        label={targetChain.name}
        Icon={GlobeAltIcon}
        color="secondary"
      >
        {isLocal && (
          <p className="dark:text-dark-300 mt-1 text-xs text-gray-400">
            mock encryption
          </p>
        )}
      </StatCard>
      <StatCard
        value={health.data ? "Online" : health.isError ? "Offline" : "…"}
        label="Service"
        Icon={ServerStackIcon}
        color={health.data ? "success" : health.isError ? "error" : "warning"}
      >
        <p className="dark:text-dark-300 mt-1 flex items-center gap-1.5 text-xs text-gray-400">
          <span
            className={clsx(
              "size-2 shrink-0 rounded-full",
              health.data
                ? "bg-success"
                : health.isError
                  ? "bg-error"
                  : "bg-gray-300",
            )}
          />
          <span className="truncate">API: {apiText}</span>
        </p>
      </StatCard>
    </div>
  );
}
