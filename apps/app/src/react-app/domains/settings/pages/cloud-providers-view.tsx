/**
 * Local-only build: cloud organization providers no longer exist; models are
 * configured locally. The view keeps its export shape so consumers compile;
 * it renders nothing.
 */
export function CloudProvidersView(_props: {
  onManageProvider?: (id: string) => unknown;
  [key: string]: unknown;
}) {
  return null;
}
