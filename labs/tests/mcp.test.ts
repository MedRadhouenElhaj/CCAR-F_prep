import test from "node:test";
import assert from "node:assert/strict";
import { connectDocuments, readText } from "../mcp/solution/index.js";
test("MCP: actual SDK client discovers a constrained tool and catalog resource offline", async () => {
  const s = await connectDocuments();
  try {
    const tools = await s.client.listTools();
    assert.deepEqual(
      tools.tools.map((t) => t.name),
      ["lookup_document"],
    );
    assert.equal(tools.tools[0].annotations?.readOnlyHint, true);
    const catalog = await s.client.readResource({ uri: "docs://catalog" });
    assert((catalog.contents[0] as { text: string }).text.includes("design-1"));
    assert(
      !(catalog.contents[0] as { text: string }).text.includes("private-1"),
    );
  } finally {
    await s.close();
  }
});
test("MCP: success, valid empty and permission rejection remain distinct", async () => {
  const s = await connectDocuments();
  try {
    const found = readText(
      await s.client.callTool({
        name: "lookup_document",
        arguments: { document_id: "design-1" },
      }),
    ) as { found: boolean };
    assert.equal(found.found, true);
    const empty = await s.client.callTool({
      name: "lookup_document",
      arguments: { document_id: "missing-9" },
    });
    assert(!(empty as { isError?: boolean }).isError);
    assert.equal((readText(empty) as { found: boolean }).found, false);
    const denied = await s.client.callTool({
      name: "lookup_document",
      arguments: { document_id: "private-1" },
    });
    assert.equal((denied as { isError: boolean }).isError, true);
    assert.equal((readText(denied) as { retryable: boolean }).retryable, false);
  } finally {
    await s.close();
  }
});
test("MCP: schema rejects arbitrary URLs and absent IDs before lookup", async () => {
  const s = await connectDocuments();
  try {
    for (const args of [{ document_id: "https://example.com" }, {}]) {
      const result = await s.client.callTool({
        name: "lookup_document",
        arguments: args,
      });
      assert.equal((result as { isError: boolean }).isError, true);
    }
  } finally {
    await s.close();
  }
});
