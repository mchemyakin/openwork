/** @jsxImportSource react */
import { useEffect, useMemo, type ReactNode } from "react";

import {
  DenAuthContext,
  publishVerifiedDenIdentity,
  type DenAuthStatus,
  type DenAuthStore,
} from "@/react-app/kernel/den-auth-context";

export { useDenAuth, type DenAuthStatus, type DenAuthStore } from "@/react-app/kernel/den-auth-context";

/**
 * Local-only build: there is no sign-in. The auth store is a constant
 * signed-out state so every consumer takes its local path.
 */
const SIGNED_OUT_STORE: DenAuthStore = {
  status: "signed_out",
  user: null,
  verifiedIdentity: null,
  error: null,
  isSignedIn: false,
  refresh: async () => undefined,
};

export function isDenSessionRestoring(_input?: { status?: DenAuthStatus; hasUser?: boolean }): boolean {
  return false;
}

export function DenAuthProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    publishVerifiedDenIdentity(null);
  }, []);
  const store = useMemo(() => SIGNED_OUT_STORE, []);
  return <DenAuthContext.Provider value={store}>{children}</DenAuthContext.Provider>;
}