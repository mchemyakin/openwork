export type ServerTelemetryContext = {
  method?: string;
  route?: string;
  surface?: string;
  fingerprint?: string[];
  level?: "warning";
  tags?: Record<string, string>;
  requestSignal?: AbortSignal;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isExpectedRequestCancellation(error: unknown, requestSignal: AbortSignal | undefined): boolean {
  if (!requestSignal?.aborted) return false;
  if (error === requestSignal.reason) return true;
  const visited = new Set<object>();
  let current: unknown = error;
  for (let depth = 0; depth < 6 && current !== null && current !== undefined; depth += 1) {
    if (current === requestSignal.reason) return true;
    if (!isRecord(current) || visited.has(current)) return false;
    visited.add(current);
    if (current.name === "AbortError") return true;
    if (
      current.code === "ABORT_ERR" ||
      current.code === "ECONNRESET" ||
      current.code === "ERR_STREAM_PREMATURE_CLOSE" ||
      current.code === "UND_ERR_SOCKET"
    ) return true;
    const message = current.message;
    if (typeof message === "string" && /^(?:The operation was )?aborted\.?$|^terminated$/i.test(message)) return true;
    current = current.cause;
  }
  return false;
}

/**
 * Local-only build: server-side exception reporting is removed. There is no
 * telemetry hook to forward to and no disk-full report channel; errors stay in
 * the local server logs. Kept as an explicit no-op so the error paths in the
 * server keep their shape, and always returning false matches the production
 * behaviour of the removed implementation when no desktop hook was installed.
 */
export function captureServerException(_error: unknown, _context: ServerTelemetryContext = {}): boolean {
  return false;
}
