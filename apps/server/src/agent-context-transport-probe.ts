import type { ConnectionOptions, TLSSocket } from "node:tls";

export type CloudEndpointTransportHandshake = "ok" | "failed" | "not-performed";

export type CloudEndpointTransportSkipReason =
  | "perform_probe_false"
  | "missing_endpoint"
  | "invalid_endpoint"
  | "http_loopback_no_tls";

export type ServedCertificateEvidence = {
  subjectCN: string | null;
  issuerCN: string | null;
  selfIssued: boolean;
  notAfter: string | null;
};

export type CloudEndpointTransportProbe = {
  endpointOrigin: string | null;
  endpointProtocol: "https:" | "http:" | null;
  skipReason: CloudEndpointTransportSkipReason | null;
  performed: boolean;
  verifiedHandshake: CloudEndpointTransportHandshake;
  verifyErrorCode: string | null;
  tls13Handshake: CloudEndpointTransportHandshake | null;
  tls13ErrorCode: string | null;
  tls12Handshake: CloudEndpointTransportHandshake | null;
  tls12ErrorCode: string | null;
  tls12Protocol: string | null;
  dnsResolved: boolean | null;
  tcpConnected: boolean | null;
  servedChain: ServedCertificateEvidence[];
  servedChainLength: number | null;
  systemCaCertificateCount: number | null;
  bundledCaCertificateCount: number | null;
  nodeExtraCaCertsSet: boolean;
  nodeExtraCaCertsFileReadable: boolean | null;
  nodeExtraCaCertsCertCount: number | null;
};

export type TransportProbeTlsSocket = Pick<
  TLSSocket,
  "destroy" | "getPeerCertificate" | "once" | "removeListener" | "setTimeout"
> & {
  getProtocol?: () => string | null;
};

export type TransportProbeConnector = (
  options: ConnectionOptions,
  secureConnectListener: () => void,
) => TransportProbeTlsSocket;

export type TransportProbeTlsModule = {
  connect: TransportProbeConnector;
  getCACertificates?: (type?: "default" | "system" | "bundled" | "extra") => string[];
};

export type ProbeCloudEndpointTransportInput = {
  endpointUrl: string | null;
  performProbe: boolean;
  timeoutMs?: number;
  connector?: TransportProbeConnector;
  tlsModule?: TransportProbeTlsModule;
  env?: NodeJS.ProcessEnv;
  caFileReader?: (path: string) => Promise<string> | string;
  signal?: AbortSignal;
};

function isCertificateVerificationError(code: string | null): boolean {
  if (code === null) return false;
  const value = code.toLowerCase();
  return value.includes("cert")
    || value.includes("certificate")
    || value.includes("tls")
    || value.includes("ssl")
    || value.includes("unable_to_")
    || value.includes("depth_zero")
    || value.includes("self_signed");
}

/**
 * Local-only build: cloud endpoint transport probing is removed, so this module
 * never opens a TLS connection and no handshake evidence can leave the machine.
 * The probe always reports "not performed". The exported types and the pure
 * certificate-failure helper stay because agent-context-diagnostics.ts consumes
 * them; the connector/TLS-module input fields are accepted and ignored.
 */
export async function probeCloudEndpointTransport(
  _input: ProbeCloudEndpointTransportInput,
): Promise<CloudEndpointTransportProbe> {
  return {
    endpointOrigin: null,
    endpointProtocol: null,
    skipReason: "perform_probe_false",
    performed: false,
    verifiedHandshake: "not-performed",
    verifyErrorCode: null,
    tls13Handshake: null,
    tls13ErrorCode: null,
    tls12Handshake: null,
    tls12ErrorCode: null,
    tls12Protocol: null,
    dnsResolved: null,
    tcpConnected: null,
    servedChain: [],
    servedChainLength: null,
    systemCaCertificateCount: null,
    bundledCaCertificateCount: null,
    nodeExtraCaCertsSet: false,
    nodeExtraCaCertsFileReadable: null,
    nodeExtraCaCertsCertCount: null,
  };
}

export function isCloudEndpointCertificateVerificationFailure(probe: CloudEndpointTransportProbe): boolean {
  return probe.verifiedHandshake === "failed" && isCertificateVerificationError(probe.verifyErrorCode);
}