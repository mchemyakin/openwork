import { realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";

import { readConnectCloudMcp } from "../connect-state.js";
import { ApiError } from "../errors.js";
import { externalFetch } from "../server-fetch.js";
import type { ServerConfig } from "../types.js";

import type { PreparedDriveUploadFile } from "./approved-drive-upload.js";
import {
  OPENWORK_CLOUD_UPLOADS_EXTENSION_ID,
  OUTLOOK_ATTACHMENT_MAX_BYTES,
  OUTLOOK_DRAFT_PERMISSION,
  SLACK_UPLOAD_MAX_FILES,
  SLACK_UPLOAD_PERMISSION,
} from "./cloud-upload-constants.js";
export { OPENWORK_CLOUD_UPLOADS_EXTENSION_ID } from "./cloud-upload-constants.js";

const DIRECT_UPLOAD_MAX_BYTES = 4 * 1024 * 1024;
const SLACK_CHANNEL_ID = /^[CGD][A-Z0-9]{8,}$/;
const SLACK_THREAD_TS = /^\d{1,12}\.\d{1,8}$/;
const SLACK_CONNECTION_ID = /^emc_[A-Za-z0-9]+$/;
const SLACK_COMMENT_MAX_LENGTH = 4_000;

export type CloudUploadDependencies = {
  readCloudMcp?: typeof readConnectCloudMcp;
  fetchImpl?: typeof externalFetch;
  signal?: AbortSignal;
  approvedDriveFile?: PreparedDriveUploadFile;
  approvedInChat?: boolean;
};

const workspacePathProperty = {
  type: "string",
  description: "Workspace-relative path or absolute path under an authorized workspace root.",
};

export const OPENWORK_CLOUD_UPLOAD_ACTIONS = [
  {
    extensionId: OPENWORK_CLOUD_UPLOADS_EXTENSION_ID,
    action: "drive_upload_file",
    title: "Upload a workspace file to Google Drive",
    description: "Uploads a workspace file to Google Drive outside model context, preserving bytes, basename and MIME type without Office conversion. Files above 4 MiB use direct resumable transport when enabled for the organization (Google's limit is 5 TiB). connectionId selects the requested Google account; omit only to use the default. Never retry an unconfirmed upload automatically.",
    inputSchema: {
      type: "object",
      properties: {
        path: workspacePathProperty,
        folderId: { type: "string", description: "Optional Google Drive parent folder id." },
        connectionId: { type: "string", pattern: "^(google-workspace|emc_[A-Za-z0-9]+)$", description: "Selected native Google Workspace connection; omission uses the default. Unavailable selections never fall back to another account." },
      },
      required: ["path"],
      additionalProperties: false,
    },
  },
  {
    extensionId: OPENWORK_CLOUD_UPLOADS_EXTENSION_ID,
    action: "gmail_create_draft_with_attachments",
    title: "Create a Gmail draft with workspace attachments",
    description: "Creates a reviewable Gmail draft with up to 4 MiB of attachments uploaded from authorized workspace paths through OpenWork Cloud outside model context. This does not send email. Pass connectionId to preserve the selected Google Workspace connection; omitting it uses the member's default connection.",
    inputSchema: {
      type: "object",
      properties: {
        to: { type: "string", description: "Recipient email address." },
        cc: { type: "string", description: "Optional comma-separated Cc recipients." },
        bcc: { type: "string", description: "Optional comma-separated Bcc recipients." },
        subject: { type: "string", description: "Draft subject." },
        body: { type: "string", description: "Plain-text draft body." },
        threadId: { type: "string", description: "Optional Gmail thread id for a reply draft." },
        connectionId: { type: "string", pattern: "^(google-workspace|emc_[A-Za-z0-9]+)$", description: "Optional selected native Google Workspace connection namespace." },
        paths: {
          type: "array",
          items: workspacePathProperty,
          minItems: 1,
          maxItems: 10,
          description: "One to ten authorized workspace file paths.",
        },
      },
      required: ["to", "subject", "body", "paths"],
      additionalProperties: false,
    },
  },
  {
    extensionId: OPENWORK_CLOUD_UPLOADS_EXTENSION_ID,
    action: OUTLOOK_DRAFT_PERMISSION,
    title: "Create an Outlook draft with workspace attachments",
    description: "Creates a reviewable Outlook draft, or a reply draft to one message, with workspace files attached through OpenWork Cloud outside model context: up to ten files, each under 3 MB and 4 MiB in all. This does not send email. Pass connectionId to keep the selected Microsoft 365 connection; omitting it uses the member's default.",
    inputSchema: {
      type: "object",
      properties: {
        to: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 50, description: "Recipient email addresses for a new draft; omit for a reply." },
        cc: { type: "array", items: { type: "string" }, maxItems: 50, description: "Optional Cc email addresses for a new draft." },
        bcc: { type: "array", items: { type: "string" }, maxItems: 50, description: "Optional Bcc email addresses for a new draft." },
        subject: { type: "string", description: "Draft subject." },
        body: { type: "string", description: "Plain-text draft body." },
        bodyContentType: { type: "string", enum: ["text", "html"], description: "text (default) or html. Use html for links, line breaks, tables, or an HTML signature; markup sent as text shows as literal tags." },
        replyToMessageId: { type: "string", description: "Outlook message id to reply to; the reply keeps that message's recipients and subject." },
        connectionId: { type: "string", pattern: "^(microsoft-365|emc_[A-Za-z0-9]+)$", description: "Optional selected Microsoft 365 connection." },
        paths: {
          type: "array",
          items: workspacePathProperty,
          minItems: 1,
          maxItems: 10,
          description: "One to ten authorized workspace file paths.",
        },
      },
      required: ["body", "paths"],
      additionalProperties: false,
    },
  },
  {
    extensionId: OPENWORK_CLOUD_UPLOADS_EXTENSION_ID,
    action: SLACK_UPLOAD_PERMISSION,
    title: "Upload workspace files to Slack",
    description: "Uploads one to ten workspace files (4 MiB in all) to a Slack channel or a thread in it as the member through OpenWork Cloud outside model context. channelId is a Slack conversation ID, not a #name. Set threadTs to reply in a thread. connectionId selects one Slack connection and never falls back to another. Never retry an unconfirmed upload automatically.",
    inputSchema: {
      type: "object",
      properties: {
        channelId: { type: "string", pattern: SLACK_CHANNEL_ID.source, description: "Slack conversation ID, not a #name." },
        threadTs: { type: "string", pattern: SLACK_THREAD_TS.source, description: "Parent Slack message timestamp for a thread reply." },
        initialComment: { type: "string", minLength: 1, maxLength: SLACK_COMMENT_MAX_LENGTH, description: "Optional message shown with the files." },
        connectionId: { type: "string", pattern: SLACK_CONNECTION_ID.source, description: "Optional selected Slack connection. Unavailable selections never fall back to another connection." },
        paths: {
          type: "array",
          items: workspacePathProperty,
          minItems: 1,
          maxItems: SLACK_UPLOAD_MAX_FILES,
          description: "One to ten authorized workspace file paths.",
        },
      },
      required: ["channelId", "paths"],
      additionalProperties: false,
    },
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown, key: string) {
  if (!isRecord(value)) return "";
  const field = value[key];
  return typeof field === "string" ? field.trim() : "";
}

function pushUniqueResolvedPath(paths: string[], path: string) {
  const trimmed = path.trim();
  if (!trimmed) return;
  const resolved = resolve(trimmed);
  if (!paths.includes(resolved)) paths.push(resolved);
}

export function isWithinRoot(path: string, root: string) {
  const child = relative(root, path);
  return child === "" || (!!child && !child.startsWith("..") && !isAbsolute(child));
}

export function allowedRoots(config: ServerConfig) {
  const roots: string[] = [];
  for (const workspace of config.workspaces) pushUniqueResolvedPath(roots, workspace.path);
  for (const root of config.authorizedRoots) pushUniqueResolvedPath(roots, root);
  return roots;
}

export function searchRoots(config: ServerConfig, context: Record<string, unknown>, roots: string[]) {
  const candidates: string[] = [];
  const directory = readString(context, "directory");
  const worktree = readString(context, "worktree");
  if (directory) pushUniqueResolvedPath(candidates, directory);
  if (worktree) pushUniqueResolvedPath(candidates, worktree);
  for (const workspace of config.workspaces) pushUniqueResolvedPath(candidates, workspace.path);
  for (const root of roots) pushUniqueResolvedPath(candidates, root);
  return candidates.filter((candidate) => roots.some((root) => isWithinRoot(candidate, root)));
}

export async function resolveAuthorizedFile(config: ServerConfig, context: Record<string, unknown>, requested: string, maxBytes = DIRECT_UPLOAD_MAX_BYTES) {
  const roots = allowedRoots(config);
  if (!roots.length) throw new ApiError(400, "invalid_payload", "No authorized workspace roots are available.");
  const realRoots: string[] = [];
  for (const root of roots) {
    try {
      pushUniqueResolvedPath(realRoots, await realpath(root));
    } catch (error) {
      if (!isRecord(error) || error.code !== "ENOENT") throw error;
    }
  }
  const candidates = isAbsolute(requested)
    ? [resolve(requested)]
    : searchRoots(config, context, roots).map((root) => resolve(root, requested));
  for (const candidate of candidates) {
    if (!roots.some((root) => isWithinRoot(candidate, root))) continue;
    try {
      const realCandidate = await realpath(candidate);
      if (!realRoots.some((root) => isWithinRoot(realCandidate, root))) continue;
      const info = await stat(realCandidate);
      if (!info.isFile()) continue;
      if (info.size < 1 || info.size > maxBytes) {
        throw new ApiError(413, "file_too_large", `Uploads support non-empty files up to ${maxBytes} bytes.`, {
          size: info.size,
          maxBytes,
        });
      }
      return realCandidate;
    } catch (error) {
      if (isRecord(error) && error.code === "ENOENT") continue;
      throw error;
    }
  }
  throw new ApiError(404, "file_not_found", "File was not found inside an authorized workspace root.", { path: requested });
}

export function mimeTypeForPath(path: string) {
  const lower = path.toLowerCase();
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (lower.endsWith(".mp3")) return "audio/mpeg";
  if (lower.endsWith(".wav")) return "audio/wav";
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (lower.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (lower.endsWith(".pptx")) return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  if (lower.endsWith(".csv")) return "text/csv";
  if (lower.endsWith(".txt")) return "text/plain";
  if (lower.endsWith(".md")) return "text/markdown";
  if (lower.endsWith(".json")) return "application/json";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

export async function cloudUploadEndpoint(config: ServerConfig, suffix: string, dependencies: CloudUploadDependencies) {
  const cloud = await (dependencies.readCloudMcp ?? readConnectCloudMcp)(config);
  const endpoint = readString(cloud, "url");
  const headers = isRecord(cloud?.headers) ? cloud.headers : null;
  const authorization = headers && typeof headers.Authorization === "string"
    ? headers.Authorization
    : headers && typeof headers.authorization === "string"
      ? headers.authorization
      : "";
  if (!endpoint || !authorization) {
    throw new ApiError(409, "cloud_not_connected", "OpenWork Cloud must be connected before uploading files.");
  }
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new ApiError(409, "cloud_endpoint_invalid", "The configured OpenWork Cloud endpoint is invalid.");
  }
  const mcpSuffix = "/mcp/agent";
  if (!url.pathname.replace(/\/+$/, "").endsWith(mcpSuffix)) {
    throw new ApiError(409, "cloud_endpoint_invalid", "The configured OpenWork Cloud endpoint must end in /mcp/agent.");
  }
  url.pathname = `${url.pathname.replace(/\/+$/, "").slice(0, -mcpSuffix.length)}${suffix}`;
  url.search = "";
  url.hash = "";
  return { url, authorization };
}

/**
 * Local-only build: the OpenWork Cloud upload transports (Google Drive, Gmail,
 * Outlook, Slack) are removed, so no request can leave the machine from this
 * module. The action schemas above stay exported for host discovery, but every
 * call is an inert no-op: extensions/index.ts turns the null result into a
 * 501 "registered but not implemented". Pure workspace-path helpers stay real
 * because drive-files.ts reuses them for its own authorized-root checks.
 */
export async function callOpenWorkCloudUploadAction(
  _config: ServerConfig,
  _action: string,
  _args: Record<string, unknown>,
  _context: Record<string, unknown>,
  _dependencies: CloudUploadDependencies = {},
) {
  return null;
}
