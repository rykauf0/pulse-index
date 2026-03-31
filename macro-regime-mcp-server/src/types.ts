export interface DataPoint { date: string; value: number; }

export interface TimeSeries {
  key: string; name: string; source: string; unit: string;
  data: DataPoint[]; latest: DataPoint | null;
}

export interface ZScore {
  key: string; name: string; currentValue: number;
  zScore: number; percentile: number;
  signal: "extreme_fear" | "fear" | "neutral" | "greed" | "extreme_greed";
}

export interface RegimeScore {
  score: number; label: string; description: string; timestamp: string;
  components: ZScore[]; methodology: string;
}

export interface CorrelationPair {
  indicator_a: string; indicator_b: string; correlation: number; sample_size: number;
}

export interface CorrelationMatrix {
  indicators: string[]; matrix: number[][]; pairs: CorrelationPair[]; period: string;
}

export interface IndicatorSnapshot {
  key: string; name: string; source: string; value: number; date: string; unit: string;
  change_1d: number | null; change_1w: number | null; change_1m: number | null;
}

export interface DashboardSnapshot { timestamp: string; indicators: IndicatorSnapshot[]; regime: RegimeScore; }

export interface FredObservation { date: string; value: string; }
export interface FredResponse { observations: FredObservation[]; }

export interface AlternativeMeFngEntry { value: string; value_classification: string; timestamp: string; }
export interface AlternativeMeFngResponse { data: AlternativeMeFngEntry[]; }

export interface YahooChartResult {
  timestamp: number[];
  indicators: { quote: Array<{ close: (number | null)[] }>; };
}
export interface YahooResponse { chart: { result: YahooChartResult[] | null; error: unknown; }; }
