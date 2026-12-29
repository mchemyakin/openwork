import { useQuery, type QueryState } from "@tanstack/react-query";
import type { DesktopFreeAccessStatus } from "@/app/lib/inference-access";
import { useDenAuth } from "./den-auth-provider";

/**
 * Local-only build: the "OpenWork Free" cloud auto-access path no longer
 * exists. The hooks keep their shapes so consumers compile, but never fetch
 * and always report "no cloud access state".
 */

export function AutoRejectedTurnRecoveryBridge() {
  return null;
}

export function openAutoUpdate() {}

export function openAutoProviderSettings() {
  const workspace = window.location.hash.match(/^#(\/workspace\/[^/]+)/)?.[1] ?? "";
  window.location.hash = `${workspace}/settings/ai`;
}

export function useObservedAutoAccessSnapshot(
  _override?: unknown,
): QueryState<DesktopFreeAccessStatus> | undefined {
  return undefined;
}

export function useObservedAutoAccessStatus(
  _override?: unknown,
): DesktopFreeAccessStatus | undefined {
  return undefined;
}

export function useAutoAccess(_available: boolean, _override?: unknown) {
  const query = useQuery({
    queryKey: ["auto-access", "local-disabled"],
    enabled: false,
    queryFn: async (): Promise<DesktopFreeAccessStatus | undefined> => undefined,
    retry: false,
  });
  return { query, auth: useDenAuth() };
}

export function AutoPickerRecovery(_props: {
  state: string;
  code?: string | null;
  resetsAt?: string | null;
  onRetry?: () => void | Promise<unknown>;
  onReload?: () => void | Promise<unknown>;
  hasAlternatives?: boolean;
}) {
  return null;
}

export function AutoAccessFooter(_props: { available: boolean; syncing?: boolean }) {
  return null;
}

export function AutoAccessNotice(_props: {
  wall: unknown;
  sessionId: string;
  workspaceId?: string;
  recovery?: unknown;
  onRetry?: () => void;
}) {
  return null;
}