/** @jsxImportSource react */
import {
  createContext,
  useCallback,
  use,
  useMemo,
  type ReactNode,
} from "react";

import {
  checkDesktopAppRestriction,
  type DesktopAppRestrictionChecker,
} from "../../../app/cloud/desktop-app-restrictions";
import type { DenDesktopConfig } from "../../../app/lib/den";
import type { ConnectPolicySyncState } from "./connect-policy-reconciler";

export type DesktopConfigStore = {
  config: DenDesktopConfig;
  loading: boolean;
  freshConfigStatus: "pending" | "ready" | "failed";
  refresh: () => Promise<void>;
  refreshFresh: () => Promise<DenDesktopConfig>;
  checkRestriction: DesktopAppRestrictionChecker;
  connectPolicySync: ConnectPolicySyncState;
};

/**
 * Local-only build: there is no control plane, so the desktop config is the
 * empty default — no org restrictions, local models allowed, nothing to sync.
 */
const LOCAL_DESKTOP_CONFIG: DenDesktopConfig = {};
const CONNECT_POLICY_SYNC: ConnectPolicySyncState = { state: "idle" };

const DesktopConfigContext = createContext<DesktopConfigStore | undefined>(
  undefined,
);

export function DesktopConfigProvider({ children }: { children: ReactNode }) {
  const checkRestriction = useCallback<DesktopAppRestrictionChecker>(
    ({ restriction }) => checkDesktopAppRestriction({ config: LOCAL_DESKTOP_CONFIG, restriction }),
    [],
  );
  const value = useMemo<DesktopConfigStore>(() => ({
    config: LOCAL_DESKTOP_CONFIG,
    loading: false,
    freshConfigStatus: "ready",
    refresh: async () => undefined,
    refreshFresh: async () => LOCAL_DESKTOP_CONFIG,
    checkRestriction,
    connectPolicySync: CONNECT_POLICY_SYNC,
  }), [checkRestriction]);

  return (
    <DesktopConfigContext.Provider value={value}>
      {children}
    </DesktopConfigContext.Provider>
  );
}

export function useDesktopConfig(): DesktopConfigStore {
  const context = use(DesktopConfigContext);
  if (!context) {
    throw new Error("useDesktopConfig must be used within a DesktopConfigProvider");
  }
  return context;
}

export function useOrgRestrictions(): DenDesktopConfig {
  return useDesktopConfig().config;
}

export function useCheckDesktopRestriction(): DesktopAppRestrictionChecker {
  return useDesktopConfig().checkRestriction;
}

export function useDesktopRestriction(
  restriction: Parameters<DesktopAppRestrictionChecker>[0]["restriction"],
): boolean {
  return useDesktopConfig().checkRestriction({ restriction });
}