import test from "node:test";
import assert from "node:assert/strict";
import { requireLiveSettings, safeError } from "../src/live.js";
test("live guard: credentials alone never enable live execution", () => {
  assert.equal(
    requireLiveSettings([], {
      ANTHROPIC_API_KEY: "not-a-real-key",
      ANTHROPIC_MODEL: "training-model",
    }),
    null,
  );
});
test("live guard: explicit mode requires local credentials and model selection", () => {
  assert.throws(() => requireLiveSettings(["--live"], {}), /requires/);
  assert.throws(
    () =>
      requireLiveSettings(["--live"], { ANTHROPIC_API_KEY: "not-a-real-key" }),
    /requires/,
  );
  assert.equal(
    requireLiveSettings(["--live"], {
      ANTHROPIC_API_KEY: "not-a-real-key",
      ANTHROPIC_MODEL: "training-model",
    })?.model,
    "training-model",
  );
});
test("live guard: error messages redact secret-shaped values", () => {
  assert.equal(
    safeError(Error("bad sk-ant-training-secret")),
    "bad [REDACTED]",
  );
});
