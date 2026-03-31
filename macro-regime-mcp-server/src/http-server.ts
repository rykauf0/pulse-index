#!/usr/bin/env node
import { createServer as createHttpServer } from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";

const PORT = parseInt(process.env.PORT ?? "3001", 10);

const httpServer = createHttpServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", process.env.CORS_ORIGIN ?? "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id");
  res.setHeader("Access-Control-Expose-Headers", "Mcp-Session-Id");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check
  if (url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      status: "ok",
      server: "macro-regime-mcp-server",
      version: "1.0.0",
      fred_api_key: process.env.FRED_API_KEY ? "configured" : "not set",
      truflation_api_key: process.env.TRUFLATION_API_KEY ? "configured" : "not set",
    }));
    return;
  }

  // MCP endpoint — stateless mode (each request gets its own server+transport)
  if (url.pathname === "/mcp") {
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    const server = createServer();
    await server.connect(transport);

    await transport.handleRequest(req, res);

    // Clean up after response completes
    res.on("close", () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found. MCP endpoint is at /mcp, health check at /health" }));
});

httpServer.listen(PORT, () => {
  console.error(`macro-regime-mcp-server (HTTP) listening on port ${PORT}`);
  console.error(`  MCP endpoint: http://localhost:${PORT}/mcp`);
  console.error(`  Health check: http://localhost:${PORT}/health`);
  console.error(`  FRED_API_KEY: ${process.env.FRED_API_KEY ? "set" : "NOT SET"}`);
  console.error(`  TRUFLATION_API_KEY: ${process.env.TRUFLATION_API_KEY ? "set" : "NOT SET"}`);
});
