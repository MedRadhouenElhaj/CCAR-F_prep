import { lstat, readdir, realpath } from "node:fs/promises";
import { isAbsolute, resolve, sep } from "node:path";
import type { HookCallback } from "@anthropic-ai/claude-agent-sdk";

export const readTools = ["Read", "Grep", "Glob"] as const;
export type BoundaryDecision = { allowed: boolean; reason: string };
const within = (root: string, target: string) =>
  target === root || target.startsWith(root + sep);

function safeFilter(value: unknown): boolean {
  if (value === undefined) return true;
  if (typeof value !== "string") return false;
  const normalized = value.replaceAll("\\", "/");
  return (
    !isAbsolute(value) &&
    !/^[A-Za-z]:/.test(value) &&
    !normalized.split("/").includes("..")
  );
}

// A search rooted inside the fixture must not traverse a nested symlink.
// This conservative teaching policy rejects all symlinks in a recursive scope.
async function hasSymlink(path: string): Promise<boolean> {
  const entry = await lstat(path);
  if (entry.isSymbolicLink()) return true;
  if (!entry.isDirectory()) return false;
  for (const child of await readdir(path)) {
    if (await hasSymlink(resolve(path, child))) return true;
  }
  return false;
}

export async function evaluateFixtureBoundary(
  fixtureRoot: string,
  toolName: string,
  input: unknown,
): Promise<BoundaryDecision> {
  if (!(readTools as readonly string[]).includes(toolName))
    return {
      allowed: false,
      reason: "Only the three read-only fixture tools are in scope.",
    };
  if (!input || typeof input !== "object" || Array.isArray(input))
    return { allowed: false, reason: "Tool input must be an object." };
  const args = input as Record<string, unknown>;
  const rawPath = toolName === "Read" ? args.file_path : (args.path ?? ".");
  if (typeof rawPath !== "string" || !rawPath.trim())
    return {
      allowed: false,
      reason: "Supply a concrete file or search-root path.",
    };
  if (
    toolName === "Glob" &&
    (typeof args.pattern !== "string" || !safeFilter(args.pattern))
  )
    return {
      allowed: false,
      reason:
        "Glob patterns cannot be absolute or traverse parent directories.",
    };
  if (toolName === "Grep" && !safeFilter(args.glob))
    return {
      allowed: false,
      reason: "Grep glob filters cannot escape the fixture.",
    };
  try {
    const root = await realpath(fixtureRoot);
    const lexical = resolve(root, rawPath);
    if (!within(root, lexical))
      return {
        allowed: false,
        reason: "The requested path is outside the fixture directory.",
      };
    const target = await realpath(lexical);
    if (!within(root, target))
      return {
        allowed: false,
        reason: "The requested path resolves outside the fixture directory.",
      };
    if (
      (toolName === "Grep" || toolName === "Glob") &&
      (await hasSymlink(lexical))
    )
      return {
        allowed: false,
        reason: "Recursive fixture searches do not follow symbolic links.",
      };
    return {
      allowed: true,
      reason: "Canonical path is within the fixture scope.",
    };
  } catch {
    return {
      allowed: false,
      reason: "The fixture path could not be verified; refusing the read.",
    };
  }
}

export function createFixtureBoundaryHook(fixtureRoot: string): HookCallback {
  return async (input) => {
    if (input.hook_event_name !== "PreToolUse") return {};
    const decision = await evaluateFixtureBoundary(
      fixtureRoot,
      input.tool_name,
      input.tool_input,
    );
    if (decision.allowed) return {}; // Continue normal permission evaluation.
    return {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: decision.reason,
      },
    };
  };
}
