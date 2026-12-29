/**
 * Local-only build: cloud account settings belong to the removed Den control
 * plane. The components keep their export shapes so consumers compile; they
 * render nothing.
 */
export function DenSignedOutPanel(_props: Record<string, unknown>) {
  return null;
}

export function CloudAccountView(_props: {
  developerMode?: boolean;
  session?: Record<string, unknown>;
}) {
  return null;
}
