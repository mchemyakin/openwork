import type { DenClient } from "@/app/lib/den";

/**
 * Local-only build: Den re-authentication notices no longer apply. The props
 * keep their typed shape so consumers compile; the notice renders nothing.
 */
export function DenReauthNotice(_props: {
  organizationSettings?: boolean;
  ssoSlug?: string | null;
  onVerified: (client: DenClient, commitSession: () => void, token: string) => Promise<void>;
  onCancel?: () => void;
  title?: string;
  description?: string;
}) {
  return null;
}
