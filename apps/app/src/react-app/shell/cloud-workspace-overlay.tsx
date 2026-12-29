/** @jsxImportSource react */
import { createContext, type ReactNode } from "react";

import { mapCloudWorkspaceState, type CloudWorkspaceMainContentDecision } from "./cloud-workspace-status";
import type { DenCloudInstance, DenCloudInstanceUpdateDeferral } from "@/app/lib/den";

/**
 * Local-only build: cloud workspace instances are a Den control-plane concept
 * and never exist here. The context keeps its shape (always the inert
 * fallback status) so consumers compile and take their local paths.
 */

type CloudWorkspaceStatusContextValue = {
  gatewayMode: boolean;
  visible: boolean;
  instance: DenCloudInstance | null;
  accessRequired: boolean;
  requestFailed: boolean;
  updating: boolean;
  updateDeferred: DenCloudInstanceUpdateDeferral | null;
  retrying: boolean;
  viewModel: ReturnType<typeof mapCloudWorkspaceState>;
  refresh: () => Promise<void>;
  retry: () => Promise<void>;
  signOut: () => void;
  updateNow: () => void;
  takeoverActive: boolean;
  setTakeoverActive: (active: boolean) => void;
  startupStartedAt?: number;
};

const noopRefresh = async () => {};

function noopAction() {}

const INERT_STATUS: CloudWorkspaceStatusContextValue = {
  gatewayMode: false,
  visible: false,
  instance: null,
  accessRequired: false,
  requestFailed: false,
  updating: false,
  updateDeferred: null,
  retrying: false,
  viewModel: mapCloudWorkspaceState({ instance: null, updating: false, accessRequired: false }),
  refresh: noopRefresh,
  retry: noopRefresh,
  signOut: noopAction,
  updateNow: noopAction,
  takeoverActive: false,
  setTakeoverActive: noopAction,
};

export const CloudWorkspaceStatusContext = createContext<CloudWorkspaceStatusContextValue | null>(null);

export function useCloudWorkspaceStatus() {
  return INERT_STATUS;
}

export function cloudWorkspaceRequestFailureLogFields(_error: unknown) {
  return { failure_code: "cloud_instance_request_failed" };
}

export function CloudWorkspaceStatusProvider(props: { children: ReactNode }) {
  return <>{props.children}</>;
}

export function CloudWorkspaceBootTakeover(_props: {
  decision: CloudWorkspaceMainContentDecision;
  onReconnect?: () => void;
}) {
  return null;
}

export function CloudWorkspaceStatusPanel(_props: Record<string, unknown>) {
  return null;
}

export function CloudWorkspaceOverlay() {
  return null;
}
