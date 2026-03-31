import { INDICATOR_REGISTRY } from "../constants.js";
import { fetchIndicator, type FetchConfig } from "../services/api-client.js";
import { computeZScore, computeRegimeScore, computeCorrelationMatrix } from "../services/analytics.js";
import { formatSeriesMarkdown, formatSnapshotMarkdown, formatRegimeMarkdown, formatCorrelationMarkdown } from "../services/formatting.js";
import type { ListIndicatorsInput, FetchSeriesInput, FetchSnapshotInput, ComputeRegimeInput, CorrelationInput } from "../schemas/index.js";
import type { TimeSeries, DataPoint, IndicatorSnapshot, ZScore } from "../types.js";

function getConfig(): FetchConfig {
  return { fredApiKey: process.env.FRED_API_KEY ?? "", truflationApiKey: process.env.TRUFLATION_API_KEY ?? "" };
}

export async function handleListIndicators(params: ListIndicatorsInput): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  let indicators = INDICATOR_REGISTRY;
  if (params.source !== "all") indicators = indicators.filter((ind) => ind.source === params.source);
  const lines: string[] = [
    "# Available Macro Indicators\n",
    `Showing ${indicators.length} indicators${params.source !== "all" ? ` (source: ${params.source})` : ""}\n`,
    "| Key | Name | Source | Unit | Stress Signal |",
    "|-----|------|--------|------|---------------|",
  ];
  for (const ind of indicators) {
    const stressNote = ind.invert ? "\u2191 = stress" : "\u2191 = positive";
    lines.push(`| \`${ind.key}\` | ${ind.name} | ${ind.source} | ${ind.unit} | ${stressNote} |`);
  }
  lines.push("\n---\n**API Key Requirements:**\n- FRED indicators: Set `FRED_API_KEY` env var (free at fred.stlouisfed.org)\n- Yahoo/Alternative.me: No key required\n- Truflation: Set `TRUFLATION_API_KEY` env var (paid plan at truflation.com)");
  return { content: [{ type: "text", text: lines.join("\n") }] };
}

export async function handleFetchSeries(params: FetchSeriesInput): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  const config = getConfig();
  const results: TimeSeries[] = [];
  const errors: string[] = [];
  for (const key of params.indicators) {
    const meta = INDICATOR_REGISTRY.find((ind) => ind.key === key);
    if (!meta) { errors.push(`Unknown indicator: "${key}"`); continue; }
    try {
      const data = await fetchIndicator(key, params.start_date, params.end_date, config);
      results.push({ key, name: meta.name, source: meta.source, unit: meta.unit, data, latest: data.length > 0 ? data[data.length - 1] : null });
    } catch (err) { errors.push(`${key}: ${err instanceof Error ? err.message : String(err)}`); }
  }
  let text: string;
  if (params.response_format === "json") text = JSON.stringify({ series: results, errors }, null, 2);
  else { text = formatSeriesMarkdown(results); if (errors.length > 0) text += "\n\n## Errors\n" + errors.map((e) => `- ${e}`).join("\n"); }
  return { content: [{ type: "text", text }] };
}

export async function handleFetchSnapshot(params: FetchSnapshotInput): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  const config = getConfig();
  const keys = params.indicators.length > 0 ? params.indicators : INDICATOR_REGISTRY.map((ind) => ind.key);
  const today = new Date();
  const endDate = today.toISOString().split("T")[0];
  const startDate = new Date(today.getTime() - 35 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const snapshots: IndicatorSnapshot[] = [];
  const zScores: ZScore[] = [];
  const errors: string[] = [];
  for (const key of keys) {
    const meta = INDICATOR_REGISTRY.find((ind) => ind.key === key);
    if (!meta) continue;
    try {
      const data = await fetchIndicator(key, startDate, endDate, config);
      if (data.length === 0) continue;
      const latest = data[data.length - 1];
      const dayAgo = data.length > 1 ? data[data.length - 2] : null;
      const weekAgo = data.length > 5 ? data[data.length - 6] : null;
      const monthAgo = data.length > 22 ? data[data.length - 23] : null;
      snapshots.push({
        key, name: meta.name, source: meta.source, value: latest.value, date: latest.date, unit: meta.unit,
        change_1d: dayAgo ? ((latest.value - dayAgo.value) / dayAgo.value) * 100 : null,
        change_1w: weekAgo ? ((latest.value - weekAgo.value) / weekAgo.value) * 100 : null,
        change_1m: monthAgo ? ((latest.value - monthAgo.value) / monthAgo.value) * 100 : null,
      });
      const zScore = computeZScore(key, data);
      if (zScore) zScores.push(zScore);
    } catch (err) { errors.push(`${key}: ${err instanceof Error ? err.message : String(err)}`); }
  }
  const regime = computeRegimeScore(zScores);
  let text: string;
  if (params.response_format === "json") text = JSON.stringify({ timestamp: new Date().toISOString(), indicators: snapshots, regime, errors }, null, 2);
  else { text = formatSnapshotMarkdown(snapshots, regime); if (errors.length > 0) text += "\n\n## Errors\n" + errors.map((e) => `- ${e}`).join("\n"); }
  return { content: [{ type: "text", text }] };
}

export async function handleComputeRegime(params: ComputeRegimeInput): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  const config = getConfig();
  const keys = params.indicators.length > 0 ? params.indicators : INDICATOR_REGISTRY.filter((ind) => ind.regimeWeight > 0).map((ind) => ind.key);
  const today = new Date();
  const endDate = today.toISOString().split("T")[0];
  const startDate = new Date(today.getTime() - params.lookback_days * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const zScores: ZScore[] = [];
  const errors: string[] = [];
  for (const key of keys) {
    try {
      const data = await fetchIndicator(key, startDate, endDate, config);
      const zScore = computeZScore(key, data);
      if (zScore) zScores.push(zScore);
    } catch (err) { errors.push(`${key}: ${err instanceof Error ? err.message : String(err)}`); }
  }
  const regime = computeRegimeScore(zScores);
  let text: string;
  if (params.response_format === "json") text = JSON.stringify({ regime, errors }, null, 2);
  else { text = formatRegimeMarkdown(regime); if (errors.length > 0) text += "\n\n## Data Gaps\n" + errors.map((e) => `- ${e}`).join("\n"); }
  return { content: [{ type: "text", text }] };
}

export async function handleCorrelationMatrix(params: CorrelationInput): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  const config = getConfig();
  const seriesMap = new Map<string, DataPoint[]>();
  const errors: string[] = [];
  for (const key of params.indicators) {
    try {
      const data = await fetchIndicator(key, params.start_date, params.end_date, config);
      if (data.length > 0) seriesMap.set(key, data);
    } catch (err) { errors.push(`${key}: ${err instanceof Error ? err.message : String(err)}`); }
  }
  if (seriesMap.size < 2) {
    return { content: [{ type: "text", text: "Error: Need at least 2 successfully fetched indicators. " + (errors.length > 0 ? `Errors: ${errors.join("; ")}` : "") }] };
  }
  const matrix = computeCorrelationMatrix(seriesMap);
  let text: string;
  if (params.response_format === "json") text = JSON.stringify({ correlation: matrix, errors }, null, 2);
  else { text = formatCorrelationMarkdown(matrix); if (errors.length > 0) text += "\n\n## Data Gaps\n" + errors.map((e) => `- ${e}`).join("\n"); }
  return { content: [{ type: "text", text }] };
}
