import type { ReactNode } from "react";

/**
 * Local-only build: enterprise activation is a Den control-plane concept and
 * never applies here.
 */

export function useEnterpriseActivationRequired(): boolean {
  return false;
}

export function EnterpriseActivationGate({ children }: { children: ReactNode }) {
  return <>{children}</>;
}