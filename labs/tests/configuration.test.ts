import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  matchesGlob,
  selectRules,
  resolveInstructions,
  validateSkill,
  validateMcpConfig,
} from "../configuration/solution/index.js";
test("configuration: path globs match root and nested test files without matching views", () => {
  assert(matchesGlob("**/*Tests.swift", "OrderTests.swift"));
  assert(matchesGlob("**/*Tests.swift", "Sources/OrderTests.swift"));
  assert(!matchesGlob("**/*Tests.swift", "Sources/OrderView.swift"));
  assert(!matchesGlob("api/*.ts", "api/nested/file.ts"));
  assert(matchesGlob("api/**", "api/nested/file.ts"));
});
test("configuration: shared and personal scope remain distinct", () => {
  const result = resolveInstructions(
    "Sources/Orders/Order.ts",
    {
      "CLAUDE.md": "shared",
      "Sources/CLAUDE.md": "module",
      "Other/CLAUDE.md": "unrelated",
    },
    "personal",
  );
  assert.equal(result.personal, "personal");
  assert.deepEqual(
    result.shared.map((x) => x.path),
    ["CLAUDE.md", "Sources/CLAUDE.md"],
  );
  assert.deepEqual(
    selectRules(
      [{ path: "tests", patterns: ["**/*.test.ts"], instructions: [] }],
      "Sources/View.ts",
    ),
    [],
  );
});
test("configuration: skill preapproval is not a permission deny list", () => {
  const result = validateSkill({
    name: "review",
    description: "Inspect a diff",
    context: "fork",
    allowedTools: ["Read"],
  });
  assert.equal(result.isolated, true);
  assert.equal(result.securityBoundary, "permission-settings");
  assert.throws(() =>
    validateSkill({ name: "", description: "", allowedTools: [] }),
  );
});
test("configuration: shared MCP fixtures use environment expansion, not credentials", async () => {
  const config = await readFile(
    "configuration/fixtures/project/.mcp.json",
    "utf8",
  );
  assert(config.includes("${DOCUMENT_TOKEN}"));
  assert.equal(validateMcpConfig(config).serverCount, 1);
  assert.throws(
    () =>
      validateMcpConfig(
        '{"mcpServers":{"bad":{"token":"sk-ant-example-only"}}}',
      ),
    /credentials/,
  );
});
