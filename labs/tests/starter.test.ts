import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { labNames, loadLab } from "../src/registry.js";
for (const name of labNames) {
  test(`${name}: starter advertises missing behavior and solution matches the reviewed fixture`, async () => {
    const starter = await loadLab(name, "starter");
    await assert.rejects(starter.demonstrate(), /TODO:/);
    const expected = JSON.parse(
      await readFile(`${name}/expected-output.json`, "utf8"),
    );
    const original = globalThis.fetch;
    globalThis.fetch = async () => {
      throw Error("Offline demonstrations must not access the network");
    };
    try {
      assert.deepEqual(await (await loadLab(name)).demonstrate(), expected);
    } finally {
      globalThis.fetch = original;
    }
  });
}
