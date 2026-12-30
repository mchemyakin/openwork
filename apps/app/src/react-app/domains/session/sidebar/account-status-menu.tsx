/** @jsxImportSource react */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  BookOpen,
  LogOut,
  Monitor,
  MoreHorizontal,
  Settings,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { useOrganizationNavigation } from "@/react-app/infra/organization-navigation";
import { useNavigate } from "react-router";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { PublicPart } from "@/react-app/kernel/modules/public-part";
import { usePlatform } from "../../../kernel/platform";
import { isDenSessionRestoring, useDenAuth } from "../../cloud/den-auth-provider";
import { useDesktopRestriction, useOrgRestrictions } from "../../cloud/desktop-config-provider";
import { GatewayUsageMenuItem } from "../../cloud/gateway-usage-panel";
import { useControlAction, type OpenworkControlAction } from "../../../shell/control/control-provider";
import { useShellConfig } from "../../../shell/shell-config";
import type { OpenworkServerStatus } from "../../../../app/lib/openwork-server";
import {
  clearDenSession,
  createDenClient,
  readDenSettings,
} from "../../../../app/lib/den";
import { useControlPlaneDisplay } from "@/react-app/infra/control-plane-display";
import { markDesktopSignInInitiated } from "../../../../app/lib/den-sign-in-intent";
import {
  openWorkConnectAttentionTitle,
  resolveOpenWorkConnectStatus,
  type OpenWorkConnectStatus,
} from "../../connections/openwork-connect-status";
import type { SessionCloudMcpMaintenanceState } from "../../connections/use-session-mcp-maintenance";
import {
  getOpenWorkModelsActionUrl,
  hasOpenWorkModelsProvider,
  hideOpenWorkModelsPromo,
  isOpenWorkModelsPromoHidden,
  openWorkModelsPromoChangedEvent,
  useOpenWorkModelsPromoEligibility,
} from "../../cloud/openwork-models-promo";

const DOCS_URL = "https://openworklabs.com/docs";
const BOOT_STARTED_AT = Date.now();
const INITIALIZING_MS = 15_000;

type StatusDotVariant = "connected" | "loading" | "partial" | "disconnected";

function StatusDot({ variant }: { variant: StatusDotVariant }) {
  return (
    <PublicPart path="sidebar.account.indicator" value={{ variant }}>
      <span className="relative flex size-2 shrink-0 items-center justify-center">
        {variant === "loading" ? (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-9/35" />
        ) : null}
        <span
          className={cn(
            "relative inline-flex size-2 rounded-full",
            variant === "connected" && "bg-green-9",
            variant === "loading" && "bg-amber-9",
            variant === "partial" && "bg-amber-9",
            variant === "disconnected" && "bg-red-9",
          )}
        />
      </span>
    </PublicPart>
  );
}

type RuntimeStatus = {
  variant: StatusDotVariant;
  label: string;
  detail: string | null;
};

type RuntimeStatusInput = {
  clientConnected: boolean;
  openworkServerStatus: OpenworkServerStatus;
  initializing: boolean;
  reloadBusy?: boolean;
  reloadError?: string | null;
};

export function resolveRuntimeStatus(input: RuntimeStatusInput): RuntimeStatus {
  if (input.reloadBusy) {
    return {
      variant: "loading",
      label: t("status.reloading_config"),
      detail: t("config.reload_now_desc"),
    };
  }
  if (input.reloadError) {
    return { variant: "disconnected", label: t("system.reload_failed"), detail: input.reloadError };
  }
  if (input.openworkServerStatus === "disconnected" && input.initializing) {
    return {
      variant: "loading",
      label: t("session.preparing_workspace"),
      detail: t("session.loading_detail"),
    };
  }
  if (input.clientConnected) {
    return { variant: "connected", label: t("status.ready_for_tasks"), detail: null };
  }
  if (input.openworkServerStatus === "limited") {
    return { variant: "partial", label: t("status.limited_mode"), detail: t("status.limited_hint") };
  }
  return {
    variant: "disconnected",
    label: t("status.disconnected_label"),
    detail: t("status.disconnected_hint"),
  };
}

function connectDotVariant(status: OpenWorkConnectStatus): StatusDotVariant {
  if (status.state === "ready") return "connected";
  if (status.state === "checking") return "loading";
  return "disconnected";
}

export function resolveCollapsedStatus(
  runtime: RuntimeStatus | null,
  connect: OpenWorkConnectStatus | null,
): RuntimeStatus | null {
  if (runtime && runtime.variant !== "connected") return runtime;
  if (connect && connect.state === "needs_attention") {
    return {
      variant: "disconnected",
      label: `OpenWork Connect: ${connect.label}`,
      detail: connect.description,
    };
  }
  if (runtime) return runtime;
  if (connect) {
    return {
      variant: connectDotVariant(connect),
      label: `OpenWork Connect: ${connect.label}`,
      detail: connect.description,
    };
  }
  return null;
}

function accountInitials(name: string | null, email: string) {
  const source = name?.trim() || email;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function useOpenWorkModelsPromoVisible(hasOpenWorkModels: boolean) {
  const { config } = useShellConfig();
  const eligible = useOpenWorkModelsPromoEligibility();
  const [hidden, setHidden] = useState(isOpenWorkModelsPromoHidden);

  useEffect(() => {
    const sync = () => setHidden(isOpenWorkModelsPromoHidden());
    window.addEventListener(openWorkModelsPromoChangedEvent, sync);
    return () => window.removeEventListener(openWorkModelsPromoChangedEvent, sync);
  }, []);

  return eligible && config.cloudSignin && !hasOpenWorkModels && !hidden;
}

export type AccountStatusMenuProps = {
  clientConnected: boolean;
  openworkServerStatus: OpenworkServerStatus;
  developerMode: boolean;
  showConnectionStatus: boolean;
  showWorkspaceStatus?: boolean;
  providerConnectedIds: string[];
  mcpConnectedCount: number;
  reloadBusy?: boolean;
  reloadError?: string | null;
  openWorkConnectState?: SessionCloudMcpMaintenanceState;
  showSettingsButton?: boolean;
  onOpenAccountSettings?: () => void;
  onOpenComputers?: () => void;
  onSignOut?: () => void;
  onOpenDiagnostics?: () => void;
};

export function AccountStatusMenu(props: AccountStatusMenuProps) {
  const organization = useOrganizationNavigation();
  const denAuth = useDenAuth();
  const display = useControlPlaneDisplay({ brandAppName: useOrgRestrictions().brandAppName });
  const platform = usePlatform();
  const navigate = useNavigate();
  const { config: shellConfig } = useShellConfig();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [initializing, setInitializing] = useState(
    () => Date.now() - BOOT_STARTED_AT < INITIALIZING_MS,
  );

  const hasOpenWorkModels = useMemo(
    () => hasOpenWorkModelsProvider(props.providerConnectedIds),
    [props.providerConnectedIds],
  );
  const promoVisible = useOpenWorkModelsPromoVisible(hasOpenWorkModels);

  useEffect(() => {
    if (!initializing) return;
    const remaining = Math.max(0, INITIALIZING_MS - (Date.now() - BOOT_STARTED_AT));
    const timeout = window.setTimeout(() => setInitializing(false), remaining);
    return () => window.clearTimeout(timeout);
  }, [initializing]);

  const openSettings = props.onOpenAccountSettings;
  const openDocs = useCallback(() => platform.openLink(DOCS_URL), [platform]);
  const controlSettingsBlocked = useDesktopRestriction("allowControlSettings");

  const docsControlAction = useMemo<OpenworkControlAction>(() => ({
    id: "status.docs.open",
    label: "Open OpenWork docs",
    description: "Open the documentation from the account menu.",
    sideEffect: "external",
    targetRef: triggerRef,
    execute: openDocs,
  }), [openDocs]);
  useControlAction(docsControlAction);

  const settingsControlAction = useMemo<OpenworkControlAction>(() => ({
    id: "status.settings.open",
    label: "Open settings from the account menu",
    description: "Use the account menu in the sidebar footer.",
    sideEffect: "navigation",
    disabled: props.showSettingsButton === false || !openSettings,
    targetRef: triggerRef,
    execute: () => openSettings?.(),
  }), [openSettings, props.showSettingsButton]);
  useControlAction(settingsControlAction);

  const user = denAuth.user;
  const signedIn = denAuth.isSignedIn && user !== null;
  const restoringSession = isDenSessionRestoring({
    status: denAuth.status,
    hasUser: user !== null,
  });
  const serverLabel = display.serviceName;
  const accountLabel = signedIn
    ? user.name?.trim() || user.email
    : restoringSession ? serverLabel : "Account";
  const accountDetail = signedIn
    ? serverLabel
    : restoringSession ? "Restoring your session" : "";

  const runtimeStatus = props.showConnectionStatus
    ? resolveRuntimeStatus({
      clientConnected: props.clientConnected,
      openworkServerStatus: props.openworkServerStatus,
      initializing,
      reloadBusy: props.reloadBusy,
      reloadError: props.reloadError,
    })
    : null;
  const connectStatus = props.showWorkspaceStatus === false ? null : resolveOpenWorkConnectStatus(
    denAuth.isSignedIn
      || (denAuth.status === "checking" && Boolean(readDenSettings().authToken?.trim())),
    props.openWorkConnectState,
  );
  const connectNeedsAttention = connectStatus?.state === "needs_attention";
  const collapsedStatus = resolveCollapsedStatus(runtimeStatus, connectStatus);
  const showStatus = shellConfig.statusBar && (runtimeStatus !== null || connectStatus !== null);

  const logOut = () => {
    const settings = readDenSettings();
    if (settings.authToken) {
      void createDenClient({
        baseUrl: settings.baseUrl,
        token: settings.authToken,
      })
        .signOut()
        .catch(() => undefined);
    }
    clearDenSession();
    void denAuth.refresh();
  };

  return (
    <div className="flex w-full items-center gap-1">
    <DropdownMenu>
      <PublicPart path="sidebar.account.trigger" value={{}} anchor={triggerRef}>
        <DropdownMenuTrigger
          render={
            <button
              ref={triggerRef}
              type="button"
              data-testid="account-status-menu"
              data-runtime-state={runtimeStatus?.variant}
              data-connect-state={connectStatus?.state}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-lg ps-1.5 pe-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent max-lg:min-h-11"
              aria-label={signedIn ? `${accountLabel} — account and status` : "Account and status"}
              title={connectNeedsAttention
                ? openWorkConnectAttentionTitle(connectStatus.description)
                : connectStatus
                  ? `${runtimeStatus ? `${runtimeStatus.label} · ` : ""}OpenWork Connect: ${connectStatus.label}`
                  : runtimeStatus?.label}
            >
                {signedIn ? (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                    {accountInitials(user.name, user.email)}
                  </span>
                ) : (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground">
                    <UserRound size={13} />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-medium text-sidebar-foreground">
                    {accountLabel}
                  </span>
                  <span className="block truncate text-[10.5px] leading-tight text-muted-foreground">
                    {accountDetail}
                  </span>
                </span>
                {connectNeedsAttention ? (
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    <StatusDot variant="disconnected" />
                  </span>
                ) : null}
            </button>
          }
        />
      </PublicPart>
      <PublicPart path="sidebar.account.menu" value={{ label: "Account menu", Icon: MoreHorizontal }}>
        {({ label, Icon }) => <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={label}><Icon size={14} /></Button>} />}
      </PublicPart>
      <DropdownMenuContent side="top" align="start" className="w-72">
        {signedIn ? (
          <div className="px-2 py-1.5 text-[11px] text-muted-foreground">{user.email}</div>
        ) : null}
        {signedIn ? (
          <>
            <GatewayUsageMenuItem key={`${denAuth.verifiedIdentity?.organizationId}:${user.id}`} />
            <DropdownMenuSeparator />
          </>
        ) : null}

        {showStatus ? (
          <div className="mx-1 mb-1 flex flex-col gap-2 rounded-lg bg-muted/50 p-2">
            {props.developerMode ? (
              <>
                {runtimeStatus ? (
                  <div className="flex items-start gap-2">
                    <span className="mt-1">
                      <StatusDot variant={runtimeStatus.variant} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-medium text-foreground">{runtimeStatus.label}</div>
                      {runtimeStatus.detail ? (
                        <div className="text-[10.5px] leading-tight text-muted-foreground">
                          {runtimeStatus.detail}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                {connectStatus ? (
                  <div data-testid="openwork-connect-status" className="flex items-start gap-2">
                    <span className="mt-1">
                      <StatusDot variant={connectDotVariant(connectStatus)} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-medium text-foreground">
                        {`OpenWork Connect: ${connectStatus.label}`}
                      </div>
                      <div className="text-[10.5px] leading-tight text-muted-foreground">
                        {connectStatus.description}
                      </div>
                    </div>
                  </div>
                ) : null}
              </>
            ) : collapsedStatus ? (
              <div data-testid="collapsed-status" className="flex items-start gap-2">
                <span className="mt-1">
                  <StatusDot variant={collapsedStatus.variant} />
                </span>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-medium text-foreground">{collapsedStatus.label}</div>
                  {collapsedStatus.detail ? (
                    <div className="text-[10.5px] leading-tight text-muted-foreground">
                      {collapsedStatus.detail}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
            {props.showConnectionStatus && props.developerMode ? (
              <div className="text-[10.5px] leading-tight text-muted-foreground">
                {t("account.providers_connected", { count: props.providerConnectedIds.length })}
                {" · "}
                {t("account.mcp_connected", { count: props.mcpConnectedCount })}
                {` · ${t("status.developer_mode")}`}
              </div>
            ) : null}
          </div>
        ) : null}

        {connectNeedsAttention && !controlSettingsBlocked ? (
          <PublicPart path="sidebar.account.diagnostics" value={{ label: "Run diagnostics", Icon: Stethoscope }}>
            {({ label, Icon }) => (
              <DropdownMenuItem
                onClick={() => props.onOpenDiagnostics
                  ? props.onOpenDiagnostics()
                  : navigate(props.developerMode ? "/settings/debug" : "/settings/advanced/agent-access")}
              >
                <Icon className="size-3.5" />
                {label}
              </DropdownMenuItem>
            )}
          </PublicPart>
        ) : null}
        {promoVisible ? (
          <PublicPart path="sidebar.account.models" value={{ label: "OpenWork Models", Icon: Sparkles }}>
            {({ label, Icon }) => (
              <DropdownMenuItem
                onClick={() => {
                  hideOpenWorkModelsPromo();
                  if (!denAuth.isSignedIn) {
                    navigate("/settings/cloud-account");
                    markDesktopSignInInitiated();
                  }
                  platform.openLink(getOpenWorkModelsActionUrl(denAuth.isSignedIn));
                }}
              >
                <Icon className="size-3.5 text-blue-11" />
                <span className="flex min-w-0 flex-col">
                  <span>{label}</span>
                  <span className="text-[10.5px] text-muted-foreground">hosted frontier models</span>
                </span>
              </DropdownMenuItem>
            )}
          </PublicPart>
        ) : null}
        {(connectNeedsAttention && !controlSettingsBlocked) || promoVisible ? <DropdownMenuSeparator /> : null}

        {props.onOpenComputers ? (
          <PublicPart path="sidebar.account.computers" value={{ label: "My Computers", Icon: Monitor }}>
            {({ label, Icon }) => <DropdownMenuItem onClick={props.onOpenComputers}><Icon className="size-3.5" />{label}</DropdownMenuItem>}
          </PublicPart>
        ) : null}
        {props.showSettingsButton !== false ? (
          <PublicPart path="sidebar.account.settings" active={!controlSettingsBlocked} value={{ label: controlSettingsBlocked ? t("settings.tab_cloud_account") : t("status.settings"), Icon: Settings }}>
            {({ label, Icon }) => <DropdownMenuItem onClick={openSettings}><Icon className="size-3.5" />{label}</DropdownMenuItem>}
          </PublicPart>
        ) : null}
        {organization && !controlSettingsBlocked ? (
          <PublicPart path="sidebar.account.organization" value={{ label: t("status.organization_setting"), Icon: Building2 }}>
            {({ label, Icon }) => (
              <DropdownMenuItem onClick={() => organization.open()} onPointerEnter={organization.warm} onPointerLeave={organization.cancel} onFocus={organization.warm} onBlur={organization.cancel}>
                <Icon className="size-3.5" />
                {label}
              </DropdownMenuItem>
            )}
          </PublicPart>
        ) : null}
        {shellConfig.docsButton ? (
          <PublicPart path="sidebar.account.docs" value={{ label: t("status.docs"), Icon: BookOpen }}>
            {({ label, Icon }) => <DropdownMenuItem onClick={openDocs}><Icon className="size-3.5" />{label}</DropdownMenuItem>}
          </PublicPart>
        ) : null}
        {signedIn ? (
          <PublicPart path="sidebar.account.signOut" value={{}} active={false}>
            <DropdownMenuItem onClick={props.onSignOut ?? logOut}>
              <LogOut className="size-3.5" />
              Log out
            </DropdownMenuItem>
          </PublicPart>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
    </div>
  );
}
