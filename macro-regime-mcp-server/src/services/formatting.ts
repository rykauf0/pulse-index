import type { TimeSeries, RegimeScore, CorrelationMatrix, IndicatorSnapshot } from "../types.js";

function formatNumber(value: number, unit?: string): string {
  if (unit === "usd" && value >= 1000) return `$${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  if (unit === "percent" || unit === "percent_yoy") return `${value.toFixed(2)}%`;
  if (unit === "thousands") return `${value.toLocaleString("en-US")}K`;
  if (value >= 1000) return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return value.toFixed(2);
}

function formatChange(change: number): string {
  const sign = change >= 0 ? "+" : "";
  return `${sign}${change.toFixed(2)}%`;
}

function signalIcon(signal: string): string {
  switch (signal) {
    case "extreme_fear": return "\u{1F534}";
    case "fear": return "\u{1F7E0}";
    case "neutral": return "\u26AA";
    case "greed": return "\u{1F7E2}";
    case "extreme_greed": return "\u{1F535}";
    default: return "\u26AA";
  }
}

export function formatSeriesMarkdown(seriesList: TimeSeries[]): string {
  const lines: string[] = ["# Macro Indicator Time Series\n"];
  for (const series of seriesList) {
    lines.push(`## ${series.name}`);
    lines.push(`- **Source:** ${series.source}`);
    lines.push(`- **Unit:** ${series.unit}`);
    lines.push(`- **Data points:** ${series.data.length}`);
    if (series.latest) lines.push(`- **Latest:** ${series.latest.value} (${series.latest.date})`);
    const recent = series.data.slice(-10);
    if (recent.length > 0) {
      lines.push("\n| Date | Value |");
      lines.push("|------|-------|");
      for (const point of recent) lines.push(`| ${point.date} | ${formatNumber(point.value, series.unit)} |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function formatSnapshotMarkdown(indicators: IndicatorSnapshot[], regime: RegimeScore): string {
  const lines: string[] = [
    "# Macro Dashboard Snapshot\n",
    `**Regime Score:** ${regime.score}/100 — **${regime.label}**`,
    `> ${regime.description}\n`,
    "## Current Readings\n",
    "| Indicator | Value | 1D \u0394 | 1W \u0394 | 1M \u0394 |",
    "|-----------|-------|------|------|------|",
  ];
  for (const ind of indicators) {
    const val = formatNumber(ind.value, ind.unit);
    const d1 = ind.change_1d !== null ? formatChange(ind.change_1d) : "\u2014";
    const w1 = ind.change_1w !== null ? formatChange(ind.change_1w) : "\u2014";
    const m1 = ind.change_1m !== null ? formatChange(ind.change_1m) : "\u2014";
    lines.push(`| ${ind.name} | ${val} | ${d1} | ${w1} | ${m1} |`);
  }
  return lines.join("\n");
}

export function formatRegimeMarkdown(regime: RegimeScore): string {
  const lines: string[] = [
    "# Macro Regime Score\n",
    `## ${regime.score}/100 — ${regime.label}\n`,
    `> ${regime.description}\n`,
    "## Component Signals\n",
    "| Indicator | Value | Z-Score | Percentile | Signal |",
    "|-----------|-------|---------|------------|--------|",
  ];
  for (const comp of regime.components) {
    const signalEmoji = signalIcon(comp.signal);
    lines.push(`| ${comp.name} | ${formatNumber(comp.currentValue)} | ${comp.zScore > 0 ? "+" : ""}${comp.zScore} | ${comp.percentile}% | ${signalEmoji} ${comp.signal.replace(/_/g, " ")} |`);
  }
  lines.push(`\n---\n**Methodology:** ${regime.methodology}`);
  return lines.join("\n");
}

export function formatCorrelationMarkdown(matrix: CorrelationMatrix): string {
  const lines: string[] = ["# Correlation Matrix\n", `**Period:** ${matrix.period}\n`];
  const top = matrix.pairs.slice(0, 10);
  lines.push("## Strongest Correlations\n");
  lines.push("| Pair | Correlation | Observations |");
  lines.push("|------|-------------|-------------|");
  for (const pair of top) {
    const dir = pair.correlation > 0 ? "\u2191\u2191" : "\u2191\u2193";
    lines.push(`| ${pair.indicator_a} ${dir} ${pair.indicator_b} | ${pair.correlation.toFixed(3)} | ${pair.sample_size} |`);
  }
  if (matrix.indicators.length <= 8) {
    lines.push("\n## Full Matrix\n");
    const header = "| | " + matrix.indicators.join(" | ") + " |";
    const separator = "|---|" + matrix.indicators.map(() => "---").join("|") + "|";
    lines.push(header); lines.push(separator);
    for (let i = 0; i < matrix.indicators.length; i++) {
      const row = matrix.matrix[i].map((v) => i === matrix.indicators.indexOf(matrix.indicators[i]) && v === 1 ? "1.000" : v.toFixed(3));
      lines.push(`| **${matrix.indicators[i]}** | ${row.join(" | ")} |`);
    }
  }
  return lines.join("\n");
}
