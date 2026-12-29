/** @jsxImportSource react */
import { useQuery } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";

import { isWebDeployment } from "@/app/lib/openwork-deployment";
import { hydrateOpenworkServerSettingsFromEnv } from "@/app/lib/openwork-server";
import { isDesktopRuntime } from "@/app/utils";
import { AutomationRunnerBridge } from "@/react-app/domains/automations/automation-runner-bridge";
import { GlobalQueueDrainerBridge } from "@/react-app/domains/session/sync/global-queue-drainer-bridge";
import { BrandThemeProvider } from "@/react-app/domains/cloud/brand-theme";
import { DesktopConfigProvider } from "@/react-app/domains/cloud/desktop-config-provider";
import { DenAuthProvider } from "@/react-app/domains/cloud/den-auth-provider";
import { RestrictionNoticeProvider } from "@/react-app/domains/cloud/restriction-notice-provider";
import { LocalProvider } from "@/react-app/kernel/local-provider";
import { KeepAwakeBridge } from "@/react-app/domains/session/status/keep-awake-bridge";
import { useDesktopFeature, useResolvedDesktopFeature } from "@/react-app/domains/session/status/use-desktop-feature";
import { FileListPresentation, OfficeVisualReviewEnabled } from "@/lib/target-provider";
import { presentFileLists } from "@/react-app/domains/session/artifacts/file-list";
import { ServerProvider } from "@/react-app/kernel/server-provider";
import { ArchitectureMismatchGate } from "./architecture-mismatch-gate";
import { BootStateProvider } from "./boot-state";
import { DesktopRuntimeBoot } from "./desktop-runtime-boot";
import { startDebugLogger, stopDebugLogger } from "./debug-logger";
import { installHostedWebRuntimeSource } from "./hosted-web-runtime-source";
import { resolveOpenworkConnection } from "./openwork-connection";
import { ReloadCoordinatorProvider } from "./reload-coordinator";
import { LinkOpenDialog } from "./link-open-dialog";
import { ShellConfigProvider } from "./shell-config";

installHostedWebRuntimeSource();

export function resolveDefaultServerUrl(): string {
  if (isDesktopRuntime()) return "http://127.0.0.1:4096";

  const openworkUrl =
    typeof import.meta.env?.VITE_OPENWORK_URL === "string"
      ? import.meta.env.VITE_OPENWORK_URL.trim()
      : "";
  if (openworkUrl) {
    const baseUrl = openworkUrl === "/api/openwork" && typeof window !== "undefined"
      ? new URL(openworkUrl, window.location.origin).href
      : openworkUrl;
    return `${baseUrl.replace(/\/+$/, "")}/opencode`;
  }

  if (isWebDeployment() && import.meta.env.PROD && typeof window !== "undefined") {
    return `${window.location.origin}/opencode`;
  }

  const envUrl =
    typeof import.meta.env?.VITE_OPENCODE_URL === "string"
      ? import.meta.env.VITE_OPENCODE_URL.trim()
      : "";
  return envUrl || "http://127.0.0.1:4096";
}

type AppProvidersProps = {
  children: ReactNode;
};

function RunnerBridge() {
  const computersEnabled = useDesktopFeature("computers");
  return <AutomationRunnerBridge computersEnabled={computersEnabled} />;
}

function OfficeVisualReviewProvider({ children }: AppProvidersProps) {
  const officeVisualReview = useDesktopFeature("officeVisualReview");
  return (
    <OfficeVisualReviewEnabled.Provider value={officeVisualReview}>
      <FileListPresentation.Provider value={officeVisualReview ? presentFileLists : null}>
        {children}
      </FileListPresentation.Provider>
    </OfficeVisualReviewEnabled.Provider>
  );
}

function MemberAppProviders({ children }: AppProvidersProps) {
  return (
    <LocalProvider>
      <ShellConfigProvider>{children}</ShellConfigProvider>
      <Toaster />
    </LocalProvider>
  );
}

function WorkspaceBridges({ children }: AppProvidersProps) {
  const saveMemory = useDesktopFeature("browserMemorySaver");
  const throttleIdle = useDesktopFeature("idleBrowserThrottling");
  useQuery({
    queryKey: ["desktop", "browser", "throttle-idle", throttleIdle, saveMemory],
    queryFn: () => window.__OPENWORK_ELECTRON__?.browser?.throttleIdle?.(throttleIdle, saveMemory) ?? false,
    enabled: isDesktopRuntime(),
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const phonePasskeys = useResolvedDesktopFeature("browserPhonePasskeys");
  useQuery({
    queryKey: ["desktop", "browser", "phone-passkeys", phonePasskeys],
    queryFn: ({ signal }) => (signal.aborted ? false : window.__OPENWORK_ELECTRON__?.browser?.setPhonePasskeysEnabled?.(phonePasskeys === true) ?? false),
    enabled: isDesktopRuntime() && phonePasskeys !== undefined,
    networkMode: "always",
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  return (
    <>
      <RunnerBridge />
      <GlobalQueueDrainerBridge />
      <KeepAwakeBridge />
      <ReloadCoordinatorProvider><OfficeVisualReviewProvider>{children}</OfficeVisualReviewProvider></ReloadCoordinatorProvider>
      <LinkOpenDialog />
    </>
  );
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <BootStateProvider>
      <WorkspaceAppProviders>
        <DesktopRuntimeBoot />
        <DenAuthProvider>
          <DesktopConfigProvider>
            <BrandThemeProvider>
              <RestrictionNoticeProvider>
                <MemberAppProviders>
                  <WorkspaceBridges>{children}</WorkspaceBridges>
                </MemberAppProviders>
              </RestrictionNoticeProvider>
            </BrandThemeProvider>
          </DesktopConfigProvider>
        </DenAuthProvider>
      </WorkspaceAppProviders>
    </BootStateProvider>
  );
}

function WorkspaceAppProviders({ children }: AppProvidersProps) {
  hydrateOpenworkServerSettingsFromEnv();

  useEffect(() => {
    startDebugLogger({
      serverUrl: async () => (await resolveOpenworkConnection()).normalizedBaseUrl,
    });
    return () => {
      stopDebugLogger();
    };
  }, []);

  const defaultUrl = resolveDefaultServerUrl();
  return (
    <ServerProvider defaultUrl={defaultUrl}>
      <ArchitectureMismatchGate>{children}</ArchitectureMismatchGate>
    </ServerProvider>
  );
}