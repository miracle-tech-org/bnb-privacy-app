// Import Dependencies
import { useState } from "react";
import PropTypes from "prop-types";
import { useAccount, useConfig, usePublicClient, useReadContract } from "wagmi";
import { getWalletClient } from "wagmi/actions";
import { CheckBadgeIcon, XCircleIcon } from "@heroicons/react/24/outline";

// Local Imports
import { Button } from "components/ui";
import { SoftAlert } from "components/web3/SoftAlert";
import { PAYROLL, TOKEN } from "configs/contracts.config";
import { friendlyError } from "lib/errors";
import { decryptHandles } from "lib/fhevm";
import { ensureChain, withWallet } from "lib/wallet";
import { chainId, payroll } from "../shared";

// ----------------------------------------------------------------------

/** Proves the privacy rule live: ask Zama to decrypt one salary as the auditor, and show the refusal. */
export function TryDecrypt({ companyId, employee }) {
  const { address } = useAccount();
  const config = useConfig();
  const publicClient = usePublicClient({ chainId });
  const emp = useReadContract({
    ...payroll,
    functionName: "getEmployee",
    args: [companyId, employee],
  });
  const [result, setResult] = useState(null);

  async function attempt() {
    setResult({ status: "pending" });
    try {
      await ensureChain(config);
      await withWallet(config, async () =>
        decryptHandles({
          publicClient,
          walletClient: await getWalletClient(config, {
            chainId,
            account: address,
          }),
          contractAddress: PAYROLL,
          handles: [emp.data.salary],
          permitContracts: [TOKEN, PAYROLL],
        }),
      );
      setResult({
        status: "leak",
        text: "Decrypted. This should never happen: report it.",
      });
    } catch (e) {
      setResult({ status: "refused", text: friendlyError(e) });
    }
  }

  return (
    <div className="dark:border-dark-500 mt-5 space-y-3 border-t border-gray-200 pt-4">
      <Button
        variant="outlined"
        onClick={attempt}
        disabled={!emp.data || result?.status === "pending"}
        data-testid="try-decrypt"
      >
        {result?.status === "pending"
          ? "Asking Zama…"
          : "Try to decrypt one salary anyway"}
      </Button>
      {result?.status === "refused" && (
        <SoftAlert
          color="success"
          Icon={CheckBadgeIcon}
          data-testid="try-decrypt-result"
        >
          Refused by Zama&apos;s access control, as designed. ({result.text})
        </SoftAlert>
      )}
      {result?.status === "leak" && (
        <SoftAlert color="error" Icon={XCircleIcon}>
          {result.text}
        </SoftAlert>
      )}
    </div>
  );
}

TryDecrypt.propTypes = {
  companyId: PropTypes.any,
  employee: PropTypes.string,
};
