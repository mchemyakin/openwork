/** @jsxImportSource react */
import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { NavigateFunction } from "react-router";

import { readDenSettings } from "@/app/lib/den";
import {
  claimSignInReturnRoute,
  currentAppRoutePath,
  parseSignInReturnTarget,
  readSignInReturnRaw,
  subscribeSignInReturn,
  type BeginSignInResult,
  type SignInReturnTarget,
} from "@/app/lib/den-sign-in-return";
import { toast } from "@/components/ui/sonner";

export type CloudSignInRequest = {
  pendingTurn?: boolean;
  url?: string;
  fallback?: () => void;
  workspaceId?: string | null;
  sessionId?: string | null;
};

/**
 * Local-only build: there is no cloud sign-in. The callback keeps its shape
 * so consumers compile, but it never opens a sign-in page.
 */
export function useCloudSignIn() {
  return useCallback((_request: CloudSignInRequest = {}): BeginSignInResult => {
    return "fallback";
  }, []);
}

export function useRecordSignInReturnForPaste() {
  return useCallback((): (() => void) | undefined => undefined, []);
}

export function useSignInReturnTarget(): SignInReturnTarget | null {
  const raw = useSyncExternalStore(subscribeSignInReturn, () => readSignInReturnRaw(), () => null);
  return useMemo(() => parseSignInReturnTarget(raw, Date.now()), [raw]);
}

export function completeSignInReturn(navigate: NavigateFunction): boolean {
  const target = claimSignInReturnRoute();
  if (!target) return false;
  navigate(target.path, { replace: true });
  const organization = readDenSettings().activeOrgName?.trim();
  toast.success(organization ? `Signed in to ${organization}` : "Signed in", { id: "sign-in-return" });
  return true;
}
