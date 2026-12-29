import { useCallback, useState } from "react";

/**
 * Local-only build: manual sign-in codes belong to the removed Den sign-in
 * flow. The hook keeps its shape so consumers compile; submitting is a no-op.
 */
export function useManualSignInCode(_options: { onBeforeExchange?: () => (() => void) | void } = {}) {
  const [code, setCode] = useState("");
  const submit = useCallback(async () => undefined, []);
  return { code, setCode, busy: false, error: null as string | null, submit };
}