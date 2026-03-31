import type { DataPoint, ZScore, RegimeScore, CorrelationPair, CorrelationMatrix } from "../types.js";
import { INDICATOR_REGISTRY, REGIME_LABELS } from "../constants.js";

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const squaredDiffs = values.map((v) => (v - avg) ** 2);
  return Math.sqrt(squaredDiffs.reduce((sum, v) => sum + v, 0) / (values.length - 1));
}

function percentileRank(value: number, sortedValues: number[]): number {
  if (sortedValues.length === 0) return 50;
  let count = 0;
  for (const v of sortedValues) {
    if (v < value) count++;
    else if (v === value) count += 0.5;
  }
  return (count / sortedValues.length) * 100;
}

function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 3) return 0;
  const xSlice = x.slice(0, n);
  const ySlice = y.slice(0, n);
  const xMean = mean(xSlice);
  const yMean = mean(ySlice);
  let numerator = 0; let xSumSq = 0; let ySumSq = 0;
  for (let i = 0; i < n; i++) {
    const xDiff = xSlice[i] - xMean;
    const yDiff = ySlice[i] - yMean;
    numerator += xDiff * yDiff;
    xSumSq += xDiff ** 2;
    ySumSq += yDiff ** 2;
  }
  const denominator = Math.sqrt(xSumSq * ySumSq);
  if (denominator === 0) return 0;
  return numerator / denominator;
}

export function computeZScore(key: string, data: DataPoint[]): ZScore | null {
  const meta = INDICATOR_REGISTRY.find((ind) => ind.key === key);
  if (!meta || data.length < 10) return null;
  const values = data.map((d) => d.value);
  const sorted = [...values].sort((a, b) => a - b);
  const current = values[values.length - 1];
  const avg = mean(values);
  const sd = stdDev(values);
  let zScore = sd === 0 ? 0 : (current - avg) / sd;
  if (meta.invert) zScore = -zScore;
  const pct = percentileRank(current, sorted);
  const adjustedPct = meta.invert ? 100 - pct : pct;
  let signal: ZScore["signal"];
  if (adjustedPct <= 10) signal = "extreme_fear";
  else if (adjustedPct <= 30) signal = "fear";
  else if (adjustedPct <= 70) signal = "neutral";
  else if (adjustedPct <= 90) signal = "greed";
  else signal = "extreme_greed";
  return { key, name: meta.name, currentValue: current, zScore: Math.round(zScore * 100) / 100, percentile: Math.round(adjustedPct * 10) / 10, signal };
}

export function computeRegimeScore(components: ZScore[]): RegimeScore {
  const weightedComponents = components.map((comp) => {
    const meta = INDICATOR_REGISTRY.find((ind) => ind.key === comp.key);
    const weight = meta?.regimeWeight ?? 1.0;
    return { percentile: comp.percentile, weight };
  }).filter((c) => c.weight > 0);
  if (weightedComponents.length === 0) {
    return { score: 50, label: "Insufficient Data", description: "Not enough indicators available to compute a regime score", timestamp: new Date().toISOString(), components, methodology: "N/A" };
  }
  const totalWeight = weightedComponents.reduce((sum, c) => sum + c.weight, 0);
  const weightedScore = weightedComponents.reduce((sum, c) => sum + c.percentile * c.weight, 0) / totalWeight;
  const score = Math.round(Math.max(0, Math.min(100, weightedScore)) * 10) / 10;
  const regime = Object.values(REGIME_LABELS).find((r) => score >= r.min && score < r.max) ?? REGIME_LABELS["neutral"];
  return {
    score, label: regime.label, description: regime.description, timestamp: new Date().toISOString(), components,
    methodology: `Weighted percentile composite across all available indicators. Each indicator is z-scored against its own lookback period, converted to a directional percentile (0 = maximum stress/fear, 100 = maximum greed/euphoria), then averaged with configurable weights. Based on ${components.length} indicators with a total weight of ${totalWeight.toFixed(1)}.`,
  };
}

export function computeCorrelationMatrix(seriesMap: Map<string, DataPoint[]>): CorrelationMatrix {
  const keys = Array.from(seriesMap.keys());
  const n = keys.length;
  const dateSet = new Set<string>();
  for (const [, data] of seriesMap) for (const point of data) dateSet.add(point.date);
  const allDates = Array.from(dateSet).sort();
  const aligned: Map<string, Map<string, number>> = new Map();
  for (const [key, data] of seriesMap) aligned.set(key, new Map(data.map((d) => [d.date, d.value])));
  const commonDates = allDates.filter((date) => keys.every((key) => aligned.get(key)?.has(date)));
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const pairs: CorrelationPair[] = [];
  for (let i = 0; i < n; i++) {
    matrix[i][i] = 1.0;
    for (let j = i + 1; j < n; j++) {
      const xValues = commonDates.map((d) => aligned.get(keys[i])!.get(d)!);
      const yValues = commonDates.map((d) => aligned.get(keys[j])!.get(d)!);
      const corr = Math.round(pearsonCorrelation(xValues, yValues) * 1000) / 1000;
      matrix[i][j] = corr; matrix[j][i] = corr;
      pairs.push({ indicator_a: keys[i], indicator_b: keys[j], correlation: corr, sample_size: commonDates.length });
    }
  }
  pairs.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
  const startDate = commonDates[0] ?? "N/A";
  const endDate = commonDates[commonDates.length - 1] ?? "N/A";
  return { indicators: keys, matrix, pairs, period: `${startDate} to ${endDate} (${commonDates.length} common observations)` };
}
