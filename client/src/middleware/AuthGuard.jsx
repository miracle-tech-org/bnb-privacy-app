// Import Dependencies
import { Navigate, useLocation, useOutlet } from "react-router";

// Local Imports
import { useAuthContext } from "app/contexts/auth/context";
import { NotDeployed } from "components/web3/NotDeployed";
import { useContractsLive } from "hooks/useContractsLive";
import { isDeployed } from "configs/contracts.config";
import { GHOST_ENTRY_PATH, REDIRECT_URL_KEY } from "../constants/app.constant";

// ----------------------------------------------------------------------

export default function AuthGuard() {
  const outlet = useOutlet();
  const { isAuthenticated, status } = useAuthContext();
  const live = useContractsLive();

  const location = useLocation();

  // A wallet that was just switched is checked against its saved session first: keep the page meanwhile
  // (it reads only public chain data; the first load waits on the splash screen in Root)
  if (!isAuthenticated && status !== "loading") {
    return (
      <Navigate
        to={`${GHOST_ENTRY_PATH}?${REDIRECT_URL_KEY}=${location.pathname}${location.search}`}
        replace
      />
    );
  }

  if (!isDeployed || live === false) return <NotDeployed />;

  return <>{outlet}</>;
}
