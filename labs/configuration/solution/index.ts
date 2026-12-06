import { readFixture } from "../../src/fixtures.js";
export type Rule = { path: string; patterns: string[]; instructions: string[] };
export function matchesGlob(pattern: string, path: string) {
  const normalized = path.replaceAll("\\", "/");
  let regex = "";
  for (let i = 0; i < pattern.length; i++) {
    if (pattern.slice(i, i + 3) === "**/") {
      regex += "(?:.*/)?";
      i += 2;
    } else if (pattern.slice(i, i + 2) === "**") {
      regex += ".*";
      i++;
    } else if (pattern[i] === "*") regex += "[^/]*";
    else regex += pattern[i].replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${regex}$`).test(normalized);
}
export function selectRules(rules: Rule[], file: string) {
  return rules
    .filter(
      (r) =>
        r.patterns.length === 0 ||
        r.patterns.some((pattern) => matchesGlob(pattern, file)),
    )
    .map((r) => r.path);
}
export function resolveInstructions(
  file: string,
  project: Record<string, string>,
  personal?: string,
) {
  const chain = [
    "CLAUDE.md",
    ...file
      .split("/")
      .slice(0, -1)
      .map((_, i, a) => a.slice(0, i + 1).join("/") + "/CLAUDE.md"),
  ];
  return {
    personal: personal || null,
    shared: chain
      .filter((path) => path in project)
      .map((path) => ({ path, text: project[path] })),
  };
}
export function validateSkill(skill: {
  name: string;
  description: string;
  context?: string;
  allowedTools: string[];
}) {
  if (!skill.name.trim() || !skill.description.trim())
    throw Error("Discoverability requires a name and a description");
  if (skill.context && skill.context !== "fork")
    throw Error("This exercise supports the documented fork value");
  return {
    isolated: skill.context === "fork",
    preapproved: skill.allowedTools,
    securityBoundary: "permission-settings",
  };
}
export function validateMcpConfig(config: string) {
  if (/(?:sk-ant-|ghp_)[A-Za-z0-9_-]+/.test(config))
    throw Error("Do not version live credentials");
  const parsed = JSON.parse(config) as { mcpServers?: Record<string, unknown> };
  if (!parsed.mcpServers || Object.keys(parsed.mcpServers).length === 0)
    throw Error("Define at least one MCP server");
  return {
    serverCount: Object.keys(parsed.mcpServers).length,
    credentialPolicy: "environment-expansion",
  };
}
export async function demonstrate() {
  const rules = await readFixture<Rule[]>(
    new URL("../fixtures/rules.json", import.meta.url),
  );
  return {
    swiftRules: selectRules(rules, "Sources/Orders/OrderTests.swift"),
    typescriptRules: selectRules(rules, "api/order.test.ts"),
    skill: validateSkill({
      name: "review",
      description: "Review a diff for behavior defects",
      context: "fork",
      allowedTools: ["Read", "Grep", "Glob"],
    }),
  };
}
