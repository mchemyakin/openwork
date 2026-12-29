import type {
  GatewayAuthorizationRequest,
  GatewayDesktopOauthStartResponse,
  GatewayUsableModel,
} from "@openwork/types/den/gateway";

import type { RolloverOutcome } from "./engine-pool.js";
import type { EnvService } from "./env-file.js";
import { ApiError } from "./errors.js";
import type { ServerConfig } from "./types.js";

type JsonRecord = Record<string, unknown>;

/**
 * Local-only build: cloud provider sync is inert. Den gateway sessions are
 * never accepted, no provider materialization runs, and nothing is fetched.
 * The exported surface (types, session parsing, URL validation) is kept so
 * consumer types do not collapse; every network path is a no-op.
 */

export function gatewayAuthorizationUrl(raw: unknown, session: CloudProviderDenSession): string {
  if (typeof raw !== "string" || !raw.trim()) throw new ApiError(502, "invalid_authorization_url", "Den returned an invalid authorization URL");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ApiError(502, "invalid_authorization_url", "Den returned an invalid authorization URL");
  }
  const api = new URL(session.baseUrl);
  const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];
  const localBridge = url.protocol === "http:" && api.protocol === "http:" && loopbackHosts.includes(url.hostname) && loopbackHosts.includes(api.hostname);
  const bridge = url.pathname === "/gateway/connect" && (url.protocol === "https:" || localBridge);
  const google = url.origin === "https://accounts.google.com" && url.pathname === "/o/oauth2/v2/auth";
  if ((!bridge && !google) || url.username || url.password || url.hash || raw.includes(session.token)
    || [...url.searchParams.values()].some((value) => value.includes(session.token))) {
    throw new ApiError(502, "invalid_authorization_url", "Den returned an invalid authorization URL");
  }
  return raw;
}

export type CloudProviderDenSession = {
  baseUrl: string;
  token: string;
  orgId: string;
};

export type CloudProviderSyncRunResult = {
  status: "applied" | "noop" | "failed" | "no_session";
  message?: string;
};

export type CloudProviderSyncStatusProvider = {
  cloudProviderId: string;
  providerId: string;
  sourceProviderId: string;
  name: string;
  source: string | null;
  updatedAt: string | null;
  modelIds: string[];
  pinnedModelIds: string[];
  importedAt: number;
  modelConfigVersion: number;
};

export type CloudProviderSyncSkippedProvider = {
  cloudProviderId: string;
  providerId: string;
  sourceProviderId?: string;
  name: string;
  reason: "missing_credentials" | "needs_key" | "member_auth_required" | "org_credential_missing" | "no_accessible_models";
  credentialSetId?: string;
  models?: GatewayUsableModel[];
  authUrl?: string | null;
};

export type CloudProviderSyncRunDetail = {
  fingerprintChanged: boolean;
  promptChanged?: boolean;
  providerStateChanged: boolean;
  envUpserts: number;
  envDeletes: number;
  cleanupChanged: boolean;
  cleanupRuntimeChanged: boolean;
  fileChanged: boolean;
  reloadDeferred: boolean;
};

export type CloudProviderSyncStatus = {
  hasSession: boolean;
  lastRun: {
    at: string;
    status: "applied" | "noop" | "failed";
    message?: string;
    detail?: CloudProviderSyncRunDetail;
  } | null;
  providers: CloudProviderSyncStatusProvider[];
  reloadPending: boolean;
  skippedProviders: CloudProviderSyncSkippedProvider[];
};

export const AUTO_ROUTER_API_KEY_ENV = "OW_AUTO_ROUTER_API_KEY";

type CloudProviderSyncLogger = {
  warn: (message: string, metadata?: JsonRecord) => void;
  error: (message: string, metadata?: JsonRecord) => void;
};

type CloudProviderReloadOutcome = RolloverOutcome | { action: "deferred" };

export type CloudProviderSyncOptions = {
  config: ServerConfig;
  env: EnvService;
  reloadEngine: () => Promise<CloudProviderReloadOutcome>;
  engineBusy?: () => Promise<boolean>;
  fetchImpl?: typeof globalThis.fetch;
  logger?: CloudProviderSyncLogger;
  intervalMs?: number;
  liveProviderSync?: () => Promise<boolean>;
};

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRequiredString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function parseCloudProviderDenSession(value: unknown): CloudProviderDenSession | null {
  if (!isRecord(value)) return null;
  const baseUrl = readRequiredString(value.baseUrl);
  const token = readRequiredString(value.token);
  const orgId = readRequiredString(value.orgId);
  if (!baseUrl || !token || !orgId) return null;
  try {
    const url = new URL(baseUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  } catch {
    return null;
  }
  return { baseUrl: baseUrl.replace(/\/+$/, ""), token, orgId };
}

/**
 * Inert stand-in for the Den cloud-provider sync engine. It accepts a session
 * shape from the host routes but never stores it, never fetches from Den, and
 * never materializes gateway providers into the engine config.
 */
export class CloudProviderSync {
  constructor(_options: CloudProviderSyncOptions) {
    // Options are accepted for call-site compatibility and ignored.
  }

  currentSession(): CloudProviderDenSession | null {
    return null;
  }

  providerBridgeSession(): CloudProviderDenSession | null {
    return null;
  }

  suspendForSession(_session: CloudProviderDenSession): Promise<void> {
    return Promise.resolve();
  }

  setSession(_session: CloudProviderDenSession): Promise<void> {
    return Promise.resolve();
  }

  suspend(): Promise<void> {
    return Promise.resolve();
  }

  clearSession(): Promise<void> {
    return Promise.resolve();
  }

  run(_reason?: string): Promise<CloudProviderSyncRunResult> {
    return Promise.resolve({ status: "no_session" });
  }

  status(): CloudProviderSyncStatus {
    return {
      hasSession: false,
      lastRun: null,
      providers: [],
      reloadPending: false,
      skippedProviders: [],
    };
  }

  async startProviderOAuth(_providerId: string, _orgId: string, _credentialSetId?: string): Promise<GatewayDesktopOauthStartResponse> {
    throw new ApiError(401, "no_session", "Sign in to OpenWork first");
  }

  stop(): void {
    // Nothing to stop.
  }

  markReloadPending(): void {
    // No engine materialization to reload.
  }
}