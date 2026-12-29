import { useMemo } from "react"
import type { DenClient } from "@/app/lib/den"
import { useOrgFeatureState } from "@/react-app/domains/cloud/use-org-feature"

export function useCloudChatAccess(_scope: string | null) {
  return useMemo(() => ({
    client: null as DenClient | null,
    organizationId: null as string | null,
    ready: true,
    queryRoot: null,
    enabled: false,
    checking: false,
  }), [])
}

type DesktopFeatureKey = "browserAddressSearch" | "chatAndProjects" | "onboardingImprovement" | "providerAudience" | "compactChatActivity" | "inlineQuestionFlow" | "remoteSessionLiveSync" | "parentSideChats" | "conversationMentions" | "dictationPushToTalk" | "assistantProseClipboard" | "composerPasteLinks" | "browserMemorySaver" | "idleBrowserThrottling" | "browserPhonePasskeys" | "officeVisualReview" | "preloadRecentChats" | "computers" | "taskOutcomeFeedback"

export function useDesktopFeature(key: DesktopFeatureKey): boolean {
  return useResolvedDesktopFeature(key) === true
}

export function useResolvedDesktopFeature(key: DesktopFeatureKey): boolean | undefined {
  return useOrgFeatureState(key).data
}