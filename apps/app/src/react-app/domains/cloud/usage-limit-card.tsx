/**
 * Local-only build: cloud model allowance limits no longer exist; models run
 * locally through the user's own providers.
 */
export function OpenWorkModelsLimitCard(_props: {
  limit: unknown;
  sessionId: string;
  onRetry?: () => void;
}) {
  return null;
}