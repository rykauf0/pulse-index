#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListIndicatorsSchema, FetchSeriesSchema, FetchSnapshotSchema, ComputeRegimeSchema, CorrelationSchema } from "./schemas/index.js";
import { handleListIndicators, handleFetchSeries, handleFetchSnapshot, handleComputeRegime, handleCorrelationMatrix } from "./tools/handlers.js";

const server = new McpServer({ name: "macro-regime-mcp-server", version: "1.0.0" });

server.registerTool("macro_list_indicators", {
  title: "List Macro Indicators",
  description: "List all available macro economic indicators with their keys, sources, and descriptions. Use this first to discover available indicator keys.",
  inputSchema: ListIndicatorsSchema,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}, async (params) => handleListIndicators(params));

server.registerTool("macro_fetch_series", {
  title: "Fetch Indicator Time Series",
  description: "Fetch historical time series data for 1-15 macro indicators over a date range. Returns date/value arrays for charting and analysis.",
  inputSchema: FetchSeriesSchema,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
}, async (params) => handleFetchSeries(params));

server.registerTool("macro_fetch_snapshot", {
  title: "Fetch Dashboard Snapshot",
  description: "Current snapshot of all indicators with latest values, 1D/1W/1M changes, and a composite Macro Regime Score (0-100: Crisis/Stress/Neutral/Optimism/Euphoria).",
  inputSchema: FetchSnapshotSchema,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: true },
}, async (params) => handleFetchSnapshot(params));

server.registerTool("macro_compute_regime", {
  title: "Compute Macro Regime Score",
  description: "Composite Macro Regime Score (0-100). Z-scores each indicator against a lookback window, converts to directional percentiles, then computes weighted average. 0-20=Crisis, 20-40=Stress, 40-60=Neutral, 60-80=Optimism, 80-100=Euphoria.",
  inputSchema: ComputeRegimeSchema,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: true },
}, async (params) => handleComputeRegime(params));

server.registerTool("macro_correlation_matrix", {
  title: "Compute Correlation Matrix",
  description: "Pearson correlations between 2-10 macro indicators over a date range. Returns sorted strongest pairs and full NxN matrix. Values: -1 (inverse) to +1 (positive).",
  inputSchema: CorrelationSchema,
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
}, async (params) => handleCorrelationMatrix(params));

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("macro-regime-mcp-server running on stdio");
  console.error(`Config: FRED_API_KEY=${process.env.FRED_API_KEY ? "set" : "NOT SET"}, TRUFLATION_API_KEY=${process.env.TRUFLATION_API_KEY ? "set" : "NOT SET"}`);
}

main().catch((error) => { console.error("Fatal error:", error); process.exit(1); });
