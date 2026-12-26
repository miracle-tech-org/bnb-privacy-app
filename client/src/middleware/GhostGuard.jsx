// Import Dependencies
import { Navigate, useLocation, useOutlet } from "react-router";

// Local Imports
import { useAuthContext } from "app/contexts/auth/context";
import { HOME_PATH, REDIRECT_URL_KEY } from "constants/app.constant";

// ----------------------------------------------------------------------

export default function GhostGuard() {
  const outlet = useOutlet();
  const { isAuthenticated } = useAuthContext();
  // The router's location, not window.location: this guard can render once more after the browser URL
  // has already moved on, and would then lose the redirect target
  const { search } = useLocation();

  const url = new URLSearchParams(search).get(REDIRECT_URL_KEY);

  if (isAuthenticated) {
    // Only same-app paths, so a crafted link can't send a signed-in user elsewhere
    if (url?.startsWith("/") && !url.startsWith("//")) {
      return <Navigate to={url} replace />;
    }
    return <Navigate to={HOME_PATH} replace />;
  }

  return <>{outlet}</>;
}
