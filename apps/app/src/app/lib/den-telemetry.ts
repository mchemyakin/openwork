/**
 * Local-only build: Den telemetry is removed. No events are queued, batched,
 * or posted to any telemetry ingest endpoint — this build never contacts a
 * Den host. The export surface is preserved so session sync and the session
 * route keep compiling, but every entry point is inert.
 */
import type { DenSettings } from "./den";

export type TelemetryDimensionInput = {
  type: string;
  value?: string;
  label: string;
  metadata?: Record<string, unknown>;
};

type TelemetryEventFields = {
  sessionId?: string;
  durationMs?: number;
  success?: boolean;
  dimensions?: TelemetryDimensionInput[];
};

/** Never resolves: there is no telemetry ingest endpoint in this build. */
export function resolveDenTelemetryIngestUrl(_settings: DenSettings): string | null {
  return null;
}

/** Never resolves: there is no telemetry context in this build. */
export function telemetryContextKey(_settings: DenSettings): string | null {
  return null;
}

/** No-op: telemetry events are not reported off this machine. */
export function trackTelemetryEvent(_type: string, _fields: TelemetryEventFields = {}): void {
}

/** No-op: session activity is not reported off this machine. */
export function trackSessionActive(_sessionId?: string, _dimensions?: TelemetryDimensionInput[]): void {
}

/** No-op: task starts are not reported off this machine. */
export function trackTaskStarted(_sessionId: string, _dimensions?: TelemetryDimensionInput[]): void {
}

/** No-op: task completions are not reported off this machine. */
export function trackTaskCompleted(_sessionId: string, _durationMs: number): void {
}

/** No-op: task failures are not reported off this machine. */
export function trackTaskFailed(_sessionId: string, _durationMs: number): void {
}
