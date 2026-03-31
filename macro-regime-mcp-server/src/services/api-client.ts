import { FRED_BASE_URL, FRED_SERIES, ALTERNATIVE_ME_FNG_URL, YAHOO_FINANCE_BASE_URL, YAHOO_SYMBOLS } from "../constants.js";
import type { DataPoint, FredResponse, AlternativeMeFngResponse, YahooResponse } from "../types.js";

async function fetchJson<T>(url: string, label: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${label}: HTTP ${response.status} — ${response.statusText}`);
  return response.json() as Promise<T>;
}

export async function fetchFredSeries(seriesKey: string, startDate: string, endDate: string, apiKey: string): Promise<DataPoint[]> {
  const seriesConfig = FRED_SERIES[seriesKey];
  if (!seriesConfig) throw new Error(`Unknown FRED series key: ${seriesKey}. Available: ${Object.keys(FRED_SERIES).join(", ")}`);
  const params = new URLSearchParams({ series_id: seriesConfig.id, api_key: apiKey, file_type: "json", observation_start: startDate, observation_end: endDate, sort_order: "asc" });
  const data = await fetchJson<FredResponse>(`${FRED_BASE_URL}?${params}`, `FRED/${seriesConfig.id}`);
  return data.observations.filter((obs) => obs.value !== ".").map((obs) => ({ date: obs.date, value: parseFloat(obs.value) }));
}

export async function fetchCryptoFearGreed(limit: number = 365): Promise<DataPoint[]> {
  const params = new URLSearchParams({ limit: String(limit), format: "json" });
  const data = await fetchJson<AlternativeMeFngResponse>(`${ALTERNATIVE_ME_FNG_URL}?${params}`, "Alternative.me/FNG");
  return data.data.map((entry) => ({ date: new Date(parseInt(entry.timestamp) * 1000).toISOString().split("T")[0], value: parseFloat(entry.value) })).reverse();
}

export async function fetchYahooSeries(symbolKey: string, startDate: string, endDate: string): Promise<DataPoint[]> {
  const symbolConfig = YAHOO_SYMBOLS[symbolKey];
  if (!symbolConfig) throw new Error(`Unknown Yahoo symbol key: ${symbolKey}. Available: ${Object.keys(YAHOO_SYMBOLS).join(", ")}`);
  const period1 = Math.floor(new Date(startDate).getTime() / 1000);
  const period2 = Math.floor(new Date(endDate).getTime() / 1000);
  const params = new URLSearchParams({ period1: String(period1), period2: String(period2), interval: "1d" });
  const data = await fetchJson<YahooResponse>(`${YAHOO_FINANCE_BASE_URL}/${symbolConfig.symbol}?${params}`, `Yahoo/${symbolConfig.symbol}`);
  const result = data.chart?.result?.[0];
  if (!result) throw new Error(`Yahoo Finance returned no data for ${symbolConfig.symbol}`);
  const timestamps = result.timestamp;
  const closes = result.indicators.quote[0].close;
  const points: DataPoint[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const closeVal = closes[i];
    if (closeVal !== null && closeVal !== undefined) {
      points.push({ date: new Date(timestamps[i] * 1000).toISOString().split("T")[0], value: closeVal });
    }
  }
  return points;
}

export async function fetchTruflation(apiKey: string): Promise<DataPoint[]> {
  if (!apiKey) throw new Error("Truflation API key not configured. Sign up at https://truflation.com/truflation-api/management to get an API key, then set the TRUFLATION_API_KEY environment variable.");
  const response = await fetch("https://api.truflation.com/current", { headers: { Authorization: `Bearer ${apiKey}` } });
  if (!response.ok) throw new Error(`Truflation API: HTTP ${response.status}`);
  const data = await response.json() as Record<string, unknown>;
  const value = typeof data === "object" && data !== null && "value" in data ? Number(data.value) : NaN;
  if (isNaN(value)) throw new Error("Truflation API returned unexpected format");
  return [{ date: new Date().toISOString().split("T")[0], value }];
}

export interface FetchConfig { fredApiKey: string; truflationApiKey: string; }

export async function fetchIndicator(key: string, startDate: string, endDate: string, config: FetchConfig): Promise<DataPoint[]> {
  if (key in FRED_SERIES) return fetchFredSeries(key, startDate, endDate, config.fredApiKey);
  if (key in YAHOO_SYMBOLS) return fetchYahooSeries(key, startDate, endDate);
  if (key === "crypto_fear_greed") {
    const daysDiff = Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24));
    return fetchCryptoFearGreed(Math.max(daysDiff, 1));
  }
  if (key === "truflation_cpi") return fetchTruflation(config.truflationApiKey);
  throw new Error(`Unknown indicator key: "${key}". Use macro_list_indicators to see available indicators.`);
}
