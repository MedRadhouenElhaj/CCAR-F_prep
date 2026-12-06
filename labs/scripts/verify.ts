import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadLab, parseLab } from "../src/registry.js";
try {
  const name = parseLab(process.argv[2]);
  const actual = await (await loadLab(name, "starter")).demonstrate();
  const expected = JSON.parse(
    await readFile(`${name}/expected-output.json`, "utf8"),
  );
  assert.deepEqual(actual, expected);
  console.log(
    `${name}: starter output matches the worked fixture. Run the detailed solution tests and your own edge cases as well.`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
