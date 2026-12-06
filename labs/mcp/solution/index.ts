import { readFixture } from "../../src/fixtures.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { z } from "zod";
export const documents = await readFixture<
  {
    id: string;
    title: string;
    visibility: "public" | "private";
    body: string;
  }[]
>(new URL("../fixtures/documents.json", import.meta.url));
export async function connectDocuments() {
  const server = new McpServer({ name: "ccar-document-lab", version: "1.0.0" });
  server.registerResource(
    "catalog",
    "docs://catalog",
    {
      mimeType: "application/json",
      description: "Public document IDs and titles; no credentials.",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(
            documents
              .filter((d) => d.visibility === "public")
              .map(({ id, title }) => ({ id, title })),
          ),
        },
      ],
    }),
  );
  server.registerTool(
    "lookup_document",
    {
      description:
        "Read one approved design document by catalog ID. Read-only; does not browse arbitrary URLs or modify documents.",
      inputSchema: { document_id: z.string().regex(/^[a-z]+-\d+$/) },
      annotations: { readOnlyHint: true, destructiveHint: false },
    },
    async ({ document_id }) => {
      const document = documents.find((d) => d.id === document_id);
      if (!document)
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ found: false, documents: [] }),
            },
          ],
        };
      if (document.visibility !== "public")
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: JSON.stringify({
                category: "permission",
                retryable: false,
                code: "ACCESS_DENIED",
                message:
                  "The catalog does not grant access to restricted documents.",
              }),
            },
          ],
        };
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              found: true,
              document: { ...document, source: `docs://${document.id}` },
            }),
          },
        ],
      };
    },
  );
  const client = new Client({ name: "ccar-learner", version: "1.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}
export function readText(result: unknown): unknown {
  if (
    !result ||
    typeof result !== "object" ||
    !("content" in result) ||
    !Array.isArray(result.content)
  )
    throw Error("Expected a normal MCP tool result with content");
  const blocks = result.content as { type: string; text?: string }[];
  const text = blocks.find((b) => b.type === "text")?.text;
  if (!text) throw Error("Expected a text content block");
  return JSON.parse(text);
}
export async function demonstrate() {
  const session = await connectDocuments();
  try {
    const tools = await session.client.listTools();
    const resources = await session.client.listResources();
    const result = await session.client.callTool({
      name: "lookup_document",
      arguments: { document_id: "design-1" },
    });
    const denied = await session.client.callTool({
      name: "lookup_document",
      arguments: { document_id: "private-1" },
    });
    return {
      tools: tools.tools.map((t) => t.name),
      resources: resources.resources.map((r) => r.uri),
      document: readText(result),
      permissionError: readText(denied),
    };
  } finally {
    await session.close();
  }
}
