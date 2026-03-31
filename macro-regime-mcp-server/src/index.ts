#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./server.js";

async function main(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("macro-regime-mcp-server running on stdio");
  console.error(`Config: FRED_API_KEY=${process.env.FRED_API_KEY ? "set" : "NOT SET"}, TRUFLATION_API_KEY=${process.env.TRUFLATION_API_KEY ? "set" : "NOT SET"}`);
}

main().catch((error) => { console.error("Fatal error:", error); process.exit(1); });
