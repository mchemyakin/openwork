import type { SandboxProvider } from "@openwork/sandbox";
import type { ComputerAuthorizeResponse, ComputerGrantScope, ComputerToolCall } from "@openwork/types/den/computers";
import type { SandboxToolResult } from "../../sandbox-tool-host.js";
import type { ComputerSourceQueue } from "../den.js";
import { computerCannotTakeWork } from "../messages.js";
import { queueExecutor } from "./queue.js";
import type { SandboxExecutorAdapter } from "./sandbox.js";

export type ComputerExecutorRequest = {
  id: string;
  label: string;
  call: ComputerToolCall;
  signal: AbortSignal;
  connection?: ComputerAuthorizeResponse["connection"];
  scope?: ComputerGrantScope | null;
};
export type ComputerExecutorDeps = {
  env?: NodeJS.ProcessEnv;
  providerFactory?: (adapter: SandboxExecutorAdapter, apiKey: string, env: NodeJS.ProcessEnv) => Promise<SandboxProvider>;
  queue?: ComputerSourceQueue | null;
};
export interface ComputerExecutor {
  run(request: ComputerExecutorRequest, deps: ComputerExecutorDeps): Promise<SandboxToolResult>;
}

const executors = new Map<string, ComputerExecutor>([
  ["openwork_desktop", queueExecutor],
]);
const unsupported: ComputerExecutor = { async run({ label }) { throw new Error(computerCannotTakeWork(label)); } };
export const computerExecutor = (provider: string): ComputerExecutor => executors.get(provider) ?? unsupported;
