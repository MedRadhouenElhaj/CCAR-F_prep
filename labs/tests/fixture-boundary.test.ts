import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createFixtureBoundaryHook,
  evaluateFixtureBoundary,
} from "../src/fixture-boundary.js";

async function fixtures(run: (root: string, outside: string) => Promise<void>) {
  const temp = await mkdtemp(join(tmpdir(), "ccarf-boundary-"));
  const root = join(temp, "fixture"),
    outside = join(temp, "outside.txt");
  await mkdir(join(root, "nested"), { recursive: true });
  await writeFile(join(root, "nested", "case.json"), "{}");
  await writeFile(outside, "outside");
  try {
    await run(root, outside);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
test("fixture hook: canonical local Read/Grep/Glob paths pass normal permissions", () =>
  fixtures(async (root) => {
    assert(
      (
        await evaluateFixtureBoundary(root, "Read", {
          file_path: "nested/case.json",
        })
      ).allowed,
    );
    assert(
      (
        await evaluateFixtureBoundary(root, "Grep", {
          path: "nested",
          pattern: "case",
        })
      ).allowed,
    );
    assert(
      (await evaluateFixtureBoundary(root, "Glob", { pattern: "**/*.json" }))
        .allowed,
    );
  }));
test("fixture hook: parent paths, sibling prefixes, missing paths and write tools are denied", () =>
  fixtures(async (root, outside) => {
    for (const [name, input] of [
      ["Read", { file_path: outside }],
      ["Read", { file_path: "../outside.txt" }],
      ["Read", { file_path: root + "-sibling/case.json" }],
      ["Read", { file_path: "absent.json" }],
      ["Write", { file_path: "nested/case.json" }],
      ["Read", {}],
    ] as const)
      assert.equal(
        (await evaluateFixtureBoundary(root, name, input)).allowed,
        false,
      );
  }));
test("fixture hook: search patterns and symlink escapes cannot evade the rooted path", () =>
  fixtures(async (root, outside) => {
    await symlink(outside, join(root, "outside-link"));
    assert.equal(
      (
        await evaluateFixtureBoundary(root, "Read", {
          file_path: "outside-link",
        })
      ).allowed,
      false,
    );
    assert.equal(
      (
        await evaluateFixtureBoundary(root, "Grep", {
          path: ".",
          pattern: "secret",
        })
      ).allowed,
      false,
    );
    assert.equal(
      (await evaluateFixtureBoundary(root, "Glob", { pattern: "**/*" }))
        .allowed,
      false,
    );
    for (const pattern of ["../**/*", "/tmp/*", "C:\\outside\\*"])
      assert.equal(
        (await evaluateFixtureBoundary(root, "Glob", { pattern })).allowed,
        false,
      );
    assert.equal(
      (await evaluateFixtureBoundary(root, "Grep", { glob: "../*" })).allowed,
      false,
    );
  }));
test("fixture hook: denial is emitted independently of canUseTool or preapproval", () =>
  fixtures(async (root) => {
    const hook = createFixtureBoundaryHook(root);
    const base = {
      session_id: "training",
      transcript_path: "unused",
      cwd: root,
      permission_mode: "default",
      hook_event_name: "PreToolUse" as const,
      tool_name: "Read",
      tool_use_id: "read-1",
    };
    const output = await hook(
      { ...base, tool_input: { file_path: "../outside.txt" } },
      "read-1",
      { signal: new AbortController().signal },
    );
    assert("hookSpecificOutput" in output);
    const specific = output.hookSpecificOutput;
    assert(specific && "permissionDecision" in specific);
    assert.equal(specific.permissionDecision, "deny");
    assert.deepEqual(
      await hook(
        { ...base, tool_input: { file_path: "nested/case.json" } },
        "read-1",
        { signal: new AbortController().signal },
      ),
      {},
    );
  }));
