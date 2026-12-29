/**
 * Local-only build: product telemetry is removed. No analytics events are
 * reported off this machine — there is no PostHog (or any other) destination.
 *
 * The export surface is preserved so existing consumers keep compiling, but
 * every reporting entry point is inert. The local quality trackers from
 * `@openwork/product-analytics` are retained (they only shape events in memory
 * and feed the inert sink below), so nothing egresses.
 */
import {
  createRunQualityTracker,
  createFeatureAnalytics,
  createFeatureToolObserver,
  recordDesktopAutomationLifecycle,
  createUpdateAnalytics,
} from "@openwork/product-analytics";

export type AnalyticsProperties = Record<string, string | number | boolean | null>;

export type FirstTaskSource = "typed" | "paste" | "attachment" | "starter" | "sample";
export type FirstSubmitBlock = "model" | "auth" | "policy" | "runtime" | "attachment" | "network";
export type StarterVariant = "default" | "organization" | "library" | "none";

/** Local-only build: analytics are disabled; nothing is ever reported. */
export function isAnalyticsEnabled(): boolean {
  return false;
}

/** Stable local identifier; no analytics destination exists. */
export function getAnalyticsDistinctId(): string {
  return "local-only";
}

/** No-op: there is no analytics destination to configure. */
export function syncAnalyticsPreference(_enabled = false): void {
}

/** No-op: events are not reported off this machine. */
export function captureAnalyticsEvent(_event: string, _properties: AnalyticsProperties = {}): void {
}

/** No-op: there is no queue to flush. */
export async function flushAnalytics(): Promise<void> {
}

/** No-op: nothing to initialize. */
export function initAnalytics(): void {
}

const taskRunStarts = new Map<string, number>();

export function markTaskRunStart(sessionId: string) {
  if (sessionId.trim()) taskRunStarts.set(sessionId, Date.now());
}

export function takeTaskRunStart(sessionId: string): number | null {
  const startedAt = taskRunStarts.get(sessionId);
  if (startedAt === undefined) return null;
  taskRunStarts.delete(sessionId);
  return startedAt;
}

// Local-only trackers. They shape events in memory and feed the inert sink
// above, so they never egress.
export const taskRunQuality = createRunQualityTracker(() => typeof window === "undefined" ? undefined : window.localStorage);
export const featureAnalytics = createFeatureAnalytics(captureAnalyticsEvent);
export const observeFeatureTool = createFeatureToolObserver(featureAnalytics);
export const observeDesktopAutomationLifecycle = (event: unknown) => recordDesktopAutomationLifecycle(featureAnalytics, event);
export const updateAnalytics = createUpdateAnalytics(
  () => typeof window === "undefined" ? undefined : window.localStorage,
  captureAnalyticsEvent,
);

export function captureOnboardingEvent(_event: `onboarding_${string}`, _properties: AnalyticsProperties = {}): void {
}

export function observeFirstComposer(_editable: boolean, _modelState: "ready" | "pending" | "unavailable", _starterVariant: StarterVariant): void {
}

export function startFirstTask(_source: FirstTaskSource, _restoredDraft = false): void {
}

export function attemptFirstSubmit(): void {
}

export function blockFirstSubmit(_reason: FirstSubmitBlock, _detail?: string): void {
}

export function observeFirstSubmitDisabled(_reason: FirstSubmitBlock | null, _detail?: string): void {
}

export function captureOnboardingOutput(_turnId: string, _firstOutput: boolean, _firstText: boolean): void {
}

export function captureTaskTurnEvent(_event: string, _properties: AnalyticsProperties): void {
}
