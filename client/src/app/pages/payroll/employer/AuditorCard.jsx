// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { isAddress, zeroAddress } from "viem";
import { ShieldCheckIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Avatar, Button, Card, Input } from "components/ui";
import { CopyAddress } from "components/web3/CopyAddress";
import { useTx } from "app/contexts/tx/context";
import { useWrite } from "lib/wallet";
import { payroll } from "../shared";

// ----------------------------------------------------------------------

export function AuditorCard({ companyId, current }) {
  const { run } = useTx();
  const writeContractAsync = useWrite();
  const [who, setWho] = useState("");
  const hasAuditor = current && current !== zeroAddress;

  function save(addr) {
    run({
      title: addr === zeroAddress ? "Remove auditor" : "Set auditor",
      action: "set-auditor",
      send: () =>
        writeContractAsync({
          ...payroll,
          functionName: "setAuditor",
          args: [companyId, addr],
        }),
    }).then((r) => r && setWho(""));
  }

  return (
    <Card className="px-4 pb-4 sm:px-5" data-testid="auditor-settings">
      <div className="flex items-center justify-between py-3">
        <h2 className="dark:text-dark-100 font-medium tracking-wide text-gray-800">
          Auditor
        </h2>
      </div>
      <p>
        An auditor can decrypt the <strong>totals</strong> (payroll per period
        and total paid), never an individual salary.
      </p>
      {hasAuditor ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar
              size={9}
              initialColor="info"
              classNames={{ display: "rounded-lg" }}
            >
              <ShieldCheckIcon className="size-5" />
            </Avatar>
            <div className="min-w-0">
              <p className="dark:text-dark-300 text-xs text-gray-400">
                Current auditor
              </p>
              <CopyAddress
                value={current}
                className="dark:text-dark-100 font-medium text-gray-800"
              />
            </div>
          </div>
          <Button
            variant="flat"
            color="error"
            className="h-8 px-3 text-xs"
            onClick={() => save(zeroAddress)}
          >
            Remove
          </Button>
        </div>
      ) : (
        <p className="dark:text-dark-300 mt-4 text-gray-400">No auditor yet.</p>
      )}
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (isAddress(who.trim())) save(who.trim());
        }}
      >
        <Input
          placeholder="Auditor wallet address 0x…"
          value={who}
          onChange={(e) => setWho(e.target.value)}
          classNames={{ root: "flex-1", input: "font-mono" }}
        />
        <Button type="submit" color="primary" disabled={!isAddress(who.trim())}>
          {hasAuditor ? "Change auditor" : "Set auditor"}
        </Button>
      </form>
    </Card>
  );
}

AuditorCard.propTypes = {
  companyId: PropTypes.any,
  current: PropTypes.string,
};
