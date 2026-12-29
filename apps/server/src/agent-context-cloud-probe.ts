import {
  runtimeDiagnosticTransportInfo,
  type RuntimeDiagnosticRuntimeFamily,
  type RuntimeDiagnosticTransport,
} from "./server-fetch.js";

const STALE_ENGINE_EVIDENCE_MS = 60_000;

export type CloudCatalogProbeStatus = "observed" | "not-performed" | "failed";

export type CloudCatalogProbeStage =
  | "eligibility"
  | "dns"
  | "connect"
  | "tls"
  | "proxy"
  | "initialize_request"
  | "initialize_http"
  | "initialize_protocol"
  | "initialized_notification"
  | "tools_list_request"
  | "tools_list_http"
  | "tools_list_protocol"
  | "catalog_validation"
  | "session_cleanup"
  | "complete";

export type CloudCatalogProbeNetworkCode =
  | "ENOTFOUND"
  | "EAI_AGAIN"
  | "ECONNREFUSED"
  | "ECONNRESET"
  | "ETIMEDOUT"
  | "UND_ERR_CONNECT_TIMEOUT"
  | "CERT_HAS_EXPIRED"
  | "SELF_SIGNED_CERT_IN_CHAIN"
  | "DEPTH_ZERO_SELF_SIGNED_CERT"
  | "UNABLE_TO_VERIFY_LEAF_SIGNATURE"
  | "ERR_TLS_CERT_ALTNAME_INVALID"
  | "PROXY_ERROR"
  | "UNKNOWN_NETWORK_ERROR";

export type CloudCatalogProbeCode =
  | "catalog_observed"
  | "runtime_config_unavailable"
  | "remote_workspace_unavailable"
  | "cloud_mcp_missing"
  | "cloud_mcp_not_remote"
  | "cloud_mcp_disabled"
  | "invalid_endpoint"
  | "untrusted_endpoint"
  | "credential_missing"
  | "duplicate_authorization"
  | "probe_busy"
  | "timeout"
  | "network_error"
  | "dns_error"
  | "connection_refused"
  | "connection_reset"
  | "tls_error"
  | "proxy_error"
  | "redirect_rejected"
  | "unauthorized"
  | "forbidden"
  | "mcp_route_not_found"
  | "rate_limited"
  | "gateway_unavailable"
  | "http_error"
  | "response_too_large"
  | "invalid_content_type"
  | "invalid_utf8"
  | "invalid_json"
  | "invalid_jsonrpc_envelope"
  | "request_id_mismatch"
  | "jsonrpc_error"
  | "unsupported_protocol_version"
  | "invalid_session_header"
  | "pagination_unsupported"
  | "invalid_catalog"
  | "required_tools_missing";

export type CloudEngineRegistrationStatus =
  | "connected"
  | "disabled"
  | "failed"
  | "needs-auth"
  | "needs-client-registration"
  | "not-recorded";

export type CloudEngineRegistrationEvidence = {
  status: CloudEngineRegistrationStatus;
  source: "transport_failure" | "engine_status" | null;
  recordAgeMs: number | null;
};

export type CloudRuntimeEngineDifferential =
  | "runtime_and_engine_connected"
  | "runtime_connected_engine_failed"
  | "runtime_failed_engine_connected"
  | "runtime_and_engine_failed"
  | "runtime_probe_not_performed"
  | "engine_evidence_stale_or_unavailable";

export type CloudEndpointTrustSource =
  | "builtin-cloud"
  | "loopback"
  | "administrator-env"
  | "enterprise-activation"
  | "untrusted"
  | "not-evaluated";

export type CloudCatalogProbe = {
  performed: boolean;
  trustSource: CloudEndpointTrustSource;
  enterpriseActivationPresent: boolean;
  status: CloudCatalogProbeStatus;
  stage: CloudCatalogProbeStage;
  code: CloudCatalogProbeCode;
  networkCode: CloudCatalogProbeNetworkCode | null;
  retryable: boolean;
  runtimeFamily: RuntimeDiagnosticRuntimeFamily;
  transport: RuntimeDiagnosticTransport;
  httpStatus: number | null;
  durationMs: number;
  toolsListPerformed: boolean;
  sessionEstablished: boolean;
  cleanupAttempted: boolean;
  cleanupSucceeded: boolean | null;
  toolIds: string[];
  totalToolCount: number | null;
  requiredToolsPresent: boolean | null;
  referenceId: string | null;
  proxyConfigured: boolean;
  extraCaConfigured: boolean;
  steps: string[];
  engineRegistrationStatus: CloudEngineRegistrationStatus;
  engineEvidenceSource: "transport_failure" | "engine_status" | null;
  engineEvidenceAgeMs: number | null;
};

export type CloudCatalogProbeFetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export type ProbeOpenworkCloudCatalogInput = {
  workspaceId: string;
  workspaceType: "local";
  runtimeConfigAvailable?: boolean;
  config: Record<string, unknown> | null | undefined;
  engineRegistration: CloudEngineRegistrationEvidence;
  requestId: string;
  fetchImpl?: CloudCatalogProbeFetch;
  clock?: () => number;
  now?: () => number;
  timeoutMs?: number;
  signal?: AbortSignal;
  env?: Record<string, string | undefined>;
  activatedEnterpriseOrigin?: string | null;
};

function elapsed(startedAt: number, clock: () => number): number {
  const value = clock() - startedAt;
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

function proxyEnvConfigured(env: Record<string, string | undefined>): boolean {
  return Boolean(
    env.HTTPS_PROXY?.trim()
    || env.https_proxy?.trim()
    || env.HTTP_PROXY?.trim()
    || env.http_proxy?.trim()
    || env.ALL_PROXY?.trim()
    || env.all_proxy?.trim(),
  );
}

function extraCaEnvConfigured(env: Record<string, string | undefined>): boolean {
  return Boolean(env.NODE_EXTRA_CA_CERTS?.trim());
}

export function differentialCloudVerdict(
  probe: CloudCatalogProbe,
  engineReachableNow: boolean,
): CloudRuntimeEngineDifferential {
  if (!probe.performed) return "runtime_probe_not_performed";
  if (probe.engineRegistrationStatus === "not-recorded") return "engine_evidence_stale_or_unavailable";
  const engineConnected = probe.engineRegistrationStatus === "connected";
  if (
    !engineConnected
    && engineReachableNow
    && probe.engineEvidenceAgeMs !== null
    && probe.engineEvidenceAgeMs > STALE_ENGINE_EVIDENCE_MS
  ) {
    return "engine_evidence_stale_or_unavailable";
  }
  const runtimeConnected = probe.status === "observed";
  if (runtimeConnected && engineConnected) return "runtime_and_engine_connected";
  if (runtimeConnected) return "runtime_connected_engine_failed";
  if (engineConnected) return "runtime_failed_engine_connected";
  return "runtime_and_engine_failed";
}

/**
 * Local-only build: the independent OpenWork Cloud catalog probe (the bounded
 * MCP handshake against the cloud endpoint) is removed, so no request can
 * leave the machine from this module. The probe always reports not-performed
 * and diagnostics render the "runtime_probe_not_performed" differential. The
 * exported types and the pure differential verdict stay so the diagnostics
 * report keeps its full shape.
 */
export async function probeOpenworkCloudCatalog(
  input: ProbeOpenworkCloudCatalogInput,
): Promise<CloudCatalogProbe> {
  const clock = input.clock ?? input.now ?? Date.now;
  const startedAt = clock();
  const env = input.env ?? process.env;
  const transportInfo = runtimeDiagnosticTransportInfo();
  return {
    performed: false,
    status: "not-performed",
    stage: "eligibility",
    code: "cloud_mcp_missing",
    networkCode: null,
    retryable: false,
    httpStatus: null,
    durationMs: elapsed(startedAt, clock),
    toolsListPerformed: false,
    sessionEstablished: false,
    cleanupAttempted: false,
    cleanupSucceeded: null,
    toolIds: [],
    totalToolCount: null,
    requiredToolsPresent: null,
    referenceId: null,
    runtimeFamily: transportInfo.runtimeFamily,
    transport: transportInfo.transport,
    proxyConfigured: proxyEnvConfigured(env),
    extraCaConfigured: extraCaEnvConfigured(env),
    trustSource: "not-evaluated",
    enterpriseActivationPresent: Boolean(input.activatedEnterpriseOrigin),
    steps: ["eligibility cloud_mcp_missing (local-only build: cloud catalog probe removed)"],
    engineRegistrationStatus: input.engineRegistration.status,
    engineEvidenceSource: input.engineRegistration.source,
    engineEvidenceAgeMs: input.engineRegistration.recordAgeMs,
  };
}