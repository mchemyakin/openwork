/** @jsxImportSource react */

import { UnassignedDraftContext } from "../domains/session/chat/unassigned-draft";
import { useMemo, useState, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";

import { evalRelaunchDesktopApp } from "../../app/lib/desktop";
import { isDesktopRuntime } from "../../app/lib/runtime-env";
import { ChatDeepLinkListener } from "./chat-deep-link-listener";
import { NewProvidersListener } from "./new-providers-listener";
import { LowStorageNotifier } from "./low-storage-notifier";
import { AutomationFailureNotifier } from "@/react-app/domains/automations/automation-failure-notifier";
import { NotifyDesktopWatcher } from "./notify-desktop-watcher";
import { useDesktopFontZoomBehavior } from "./font-zoom";
import { LoadingOverlay } from "./loading-overlay";
import { useVisualViewportInset } from "../../hooks/use-visual-viewport-inset";
import { DevProfiler, DevProfilerOverlay } from "./dev-profiler";
import { ReactRenderWatchdogOverlay } from "./react-render-watchdog-overlay";
import { CloudWorkspaceOverlay, CloudWorkspaceStatusProvider } from "./cloud-workspace-overlay";
import { EngineSwitchOverlay } from "./engine-switch";
import { useEngineRouting } from "./use-engine-routing";
import { MemberApiKeyDialog } from "../domains/connections/member-api-key-dialog";
import { AppMenuProvider } from "./app-menu";
import {
  OpenworkControlProvider,
  OpenworkRouteControlActions,
  useControlAction,
  type OpenworkControlAction,
} from "./control/control-provider";
import { OpenworkContextPublisher } from "./openwork-context-publisher";
import { SessionRoute } from "./session-route";
import { DesktopUpdaterProvider } from "../domains/settings/state/desktop-updater-provider";
import { SettingsRoute } from "./settings-route";
import { ModuleProvider } from "@/react-app/kernel/modules/runtime";
import { TextComposerSlot } from "@/react-app/kernel/text-composer-slot";
import { TextComposer } from "@/react-app/domains/session/surface/composer/text-composer";
import { useOrgFeatureState } from "@/react-app/domains/cloud/use-org-feature";
import { modulePreview } from "./control/module-commands";
import { ViewHistoryProvider } from "./view-history";
import { AppProviders } from "./providers";
import { WelcomeRoute } from "./welcome-route";

function BrandThemeControlActions() {
  const applyAction = useMemo<OpenworkControlAction | null>(() => {
    if (!import.meta.env.DEV) return null;
    return {
      id: "eval.brand_theme.apply",
      label: "Apply brand theme override",
      description: "Inject brand theme (logo, icon, accent color) via desktop config for eval testing.",
      sideEffect: "mutation",
      args: [
        { name: "brandLogoUrl", type: "string", description: "Logo URL" },
        { name: "brandIconUrl", type: "string", description: "Icon URL" },
        { name: "brandAccentColor", type: "string", description: "Radix color family" },
      ],
      execute: (args) => {
        const bridge = (window as unknown as Record<string, unknown>).__openworkApplyDesktopConfig;
        if (typeof bridge !== "function") {
          return { ok: false, error: "Desktop config bridge not available (dev mode only)." };
        }
        bridge(args);
        return { applied: args };
      },
    };
  }, []);
  useControlAction(applyAction);

  const relaunchAction = useMemo<OpenworkControlAction | null>(() => {
    if (!import.meta.env.DEV) return null;
    return {
      id: "eval.app.relaunch",
      label: "Relaunch app for eval",
      description: "Dev-only eval hook that relaunches the Electron app.",
      sideEffect: "mutation",
      execute: () => evalRelaunchDesktopApp(),
    };
  }, []);
  useControlAction(relaunchAction);

  const [renderThrow, setRenderThrow] = useState<string | null>(null);
  const renderThrowAction = useMemo<OpenworkControlAction | null>(() => {
    if (!import.meta.env.DEV) return null;
    return {
      id: "eval.app.render_throw",
      label: "Throw during render for eval",
      description: "Dev-only eval hook that throws during React render so the app-level recovery screen can be exercised.",
      sideEffect: "mutation",
      requiresArgs: true,
      args: [{ name: "message", type: "string", required: true, description: "Error message to throw." }],
      execute: (args) => {
        if (typeof args !== "object" || args === null || !("message" in args) || typeof args.message !== "string") {
          return { ok: false, error: "message is required" };
        }
        setRenderThrow(args.message);
        return undefined;
      },
    };
  }, []);
  useControlAction(renderThrowAction);
  if (renderThrow) throw new Error(renderThrow);

  return null;
}

export function AppRoot() {
  return (
    <AppProviders>
      <AppViewport />
    </AppProviders>
  );
}

function AppViewport() {
  useDesktopFontZoomBehavior();
  useVisualViewportInset();
  return <ViewHistoryProvider><WorkspaceAppRoot /></ViewHistoryProvider>;
}

function AppControls({ children, workspace = false }: { children: ReactNode; workspace?: boolean }) {
  return (
    <OpenworkControlProvider>
      <OpenworkRouteControlActions />
      {workspace ? <ChatDeepLinkListener /> : null}
      {workspace ? <OpenworkContextPublisher /> : null}
      {workspace ? <BrandThemeControlActions /> : null}
      {children}
    </OpenworkControlProvider>
  );
}

function DesktopStartRoute() {
  const location = useLocation();
  const startup = isDesktopRuntime() && location.key === "default" && !location.search && !location.hash;
  return <Navigate to="/session" replace state={startup ? { desktopStartup: true } : undefined} />;
}

function WorkspaceModules({ children }: { children: ReactNode }) {
  const { enabled, resolved } = useOrgFeatureState("openworkModules");
  return <ModuleProvider enabled={resolved && enabled} preview={modulePreview}>
    <TextComposerSlot.Provider value={TextComposer}>{children}</TextComposerSlot.Provider>
  </ModuleProvider>;
}

function WorkspaceAppRoot() {
  useEngineRouting();
  const draftKey = useMemo(() => "pending:" + crypto.randomUUID(), []);

  return (
    <UnassignedDraftContext.Provider value={draftKey}>
      <DevProfiler id="AppRoot">
        <DesktopUpdaterProvider>
        <AppMenuProvider>
          <AppControls workspace>
            <CloudWorkspaceStatusProvider>
              <WorkspaceModules>
                <Routes>
              <Route
                path="/welcome"
                element={
                  <DevProfiler id="WelcomeRoute">
                    {isDesktopRuntime() ? <Navigate to="/session" replace /> : <WelcomeRoute />}
                  </DevProfiler>
                }
              />

              <Route
                path="/session"
                element={
                  <DevProfiler id="SessionRoute">
                    <SessionRoute />
                  </DevProfiler>
                }
              />
              <Route
                path="/session/:sessionId"
                element={
                  <DevProfiler id="SessionRoute">
                    <SessionRoute />
                  </DevProfiler>
                }
              />
              <Route
                path="/workspace/:workspaceId/session"
                element={
                  <DevProfiler id="SessionRoute">
                    <SessionRoute />
                  </DevProfiler>
                }
              />
              <Route
                path="/workspace/:workspaceId/session/:sessionId"
                element={
                  <DevProfiler id="SessionRoute">
                    <SessionRoute />
                  </DevProfiler>
                }
              />
              <Route
                path="/automations"
                element={
                  <DevProfiler id="AutomationsRoute">
                    <SessionRoute />
                  </DevProfiler>
                }
              />
              <Route path="/activity" element={<DevProfiler id="ActivityRoute"><SessionRoute /></DevProfiler>} />
              <Route path="/apps" element={<DevProfiler id="AppsRoute"><SessionRoute /></DevProfiler>} />
              <Route path="/dashboard/apps/:appId" element={<DevProfiler id="DashboardAppRoute"><SessionRoute /></DevProfiler>} />
              <Route path="/apps/:appId" element={<DevProfiler id="AppPreviewRoute"><SessionRoute /></DevProfiler>} />
              <Route
                path="/dashboard"
                element={
                  <DevProfiler id="DashboardRoute">
                    <SessionRoute />
                  </DevProfiler>
                }
              />
              <Route path="/workspace/:workspaceId/modules/*" element={<DevProfiler id="SessionRoute"><SessionRoute /></DevProfiler>} />
              <Route
                path="/workspace/:workspaceId/extensions/*"
                element={
                  <DevProfiler id="SessionRoute">
                    <SessionRoute />
                  </DevProfiler>
                }
              />
              <Route
                path="/extensions/*"
                element={
                  <DevProfiler id="SessionRoute">
                    <SessionRoute />
                  </DevProfiler>
                }
              />
              <Route
                path="/workspace/:workspaceId/settings/*"
                element={
                  <DevProfiler id="SettingsRoute">
                    <SettingsRoute />
                  </DevProfiler>
                }
              />
              <Route
                path="/settings/*"
                element={
                  <DevProfiler id="SettingsRoute">
                    <SettingsRoute />
                  </DevProfiler>
                }
              />
              <Route path="/" element={<DesktopStartRoute />} />
              <Route path="*" element={<Navigate to="/session" replace />} />
                </Routes>
              </WorkspaceModules>
              <LoadingOverlay />
              <CloudWorkspaceOverlay />
              <EngineSwitchOverlay />
              <MemberApiKeyDialog />
            </CloudWorkspaceStatusProvider>
          </AppControls>
        </AppMenuProvider>
        </DesktopUpdaterProvider>
      </DevProfiler>
      <NewProvidersListener />
      <AutomationFailureNotifier />
      <NotifyDesktopWatcher />
      <LowStorageNotifier />
      <DevProfilerOverlay />
      <ReactRenderWatchdogOverlay />
    </UnassignedDraftContext.Provider>
  );
}