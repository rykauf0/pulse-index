export const FRED_BASE_URL = "https://api.stlouisfed.org/fred/series/observations";
export const ALTERNATIVE_ME_FNG_URL = "https://api.alternative.me/fng/";
export const YAHOO_FINANCE_BASE_URL = "https://query1.finance.yahoo.com/v8/finance/chart";
export const TRUFLATION_BASE_URL = "https://api.truflation.com/v1";

export const FRED_SERIES: Record<string, { id: string; name: string; description: string; unit: string; invert: boolean }> = {
  sp500: { id: "SP500", name: "S&P 500", description: "S&P 500 index level — broad US equity market benchmark", unit: "index", invert: false },
  vix: { id: "VIXCLS", name: "VIX (Volatility Index)", description: "CBOE Volatility Index — market's expectation of 30-day forward volatility", unit: "index", invert: true },
  treasury_2y: { id: "DGS2", name: "2-Year Treasury Yield", description: "Market yield on 2-year US Treasury — proxy for short-term rate expectations", unit: "percent", invert: false },
  treasury_10y: { id: "DGS10", name: "10-Year Treasury Yield", description: "Market yield on 10-year US Treasury — long-term growth/inflation expectations", unit: "percent", invert: false },
  yield_spread: { id: "T10Y2Y", name: "10Y-2Y Yield Spread", description: "Difference between 10Y and 2Y yields — classic recession leading indicator. Negative = inverted curve", unit: "percent", invert: false },
  unemployment_claims: { id: "ICSA", name: "Initial Unemployment Claims", description: "Weekly initial claims for unemployment insurance — real-time labor market distress signal", unit: "thousands", invert: true },
  fed_funds: { id: "FEDFUNDS", name: "Federal Funds Rate", description: "Effective federal funds rate — the Fed's primary monetary policy tool", unit: "percent", invert: false },
  consumer_sentiment: { id: "UMCSENT", name: "Consumer Sentiment (Michigan)", description: "University of Michigan Consumer Sentiment Index — behavioral/confidence measure", unit: "index", invert: false },
  policy_uncertainty: { id: "GEPUCURRENT", name: "Global Economic Policy Uncertainty", description: "News-based index of global economic policy uncertainty — geopolitical stress proxy", unit: "index", invert: true },
};

export const YAHOO_SYMBOLS: Record<string, { symbol: string; name: string; description: string; unit: string; invert: boolean }> = {
  btc: { symbol: "BTC-USD", name: "Bitcoin (USD)", description: "Bitcoin price in US dollars", unit: "usd", invert: false },
  gold: { symbol: "GC=F", name: "Gold Futures", description: "Gold front-month futures — traditional safe-haven asset", unit: "usd", invert: false },
  dxy: { symbol: "DX-Y.NYB", name: "US Dollar Index (DXY)", description: "Dollar strength vs basket of major currencies — rising DXY = risk-off flows", unit: "index", invert: true },
};

export interface IndicatorMeta {
  key: string;
  name: string;
  description: string;
  source: "fred" | "yahoo" | "alternative_me" | "truflation";
  unit: string;
  invert: boolean;
  regimeWeight: number;
}

export const INDICATOR_REGISTRY: IndicatorMeta[] = [
  ...Object.entries(FRED_SERIES).map(([key, v]) => ({
    key, name: v.name, description: v.description, source: "fred" as const, unit: v.unit, invert: v.invert,
    regimeWeight: key === "fed_funds" ? 0.5 : 1.0,
  })),
  ...Object.entries(YAHOO_SYMBOLS).map(([key, v]) => ({
    key, name: v.name, description: v.description, source: "yahoo" as const, unit: v.unit, invert: v.invert,
    regimeWeight: key === "gold" ? 0.5 : 1.0,
  })),
  { key: "crypto_fear_greed", name: "Crypto Fear & Greed Index", description: "Composite sentiment index for crypto markets (0=Extreme Fear, 100=Extreme Greed)", source: "alternative_me", unit: "index_0_100", invert: false, regimeWeight: 0.75 },
  { key: "truflation_cpi", name: "Truflation US CPI", description: "Real-time US inflation rate from Truflation's decentralized data feeds", source: "truflation", unit: "percent_yoy", invert: true, regimeWeight: 1.0 },
];

export const REGIME_LABELS: Record<string, { min: number; max: number; label: string; description: string }> = {
  crisis: { min: 0, max: 20, label: "Crisis", description: "Multiple stress indicators converging — historically best long-term entry points" },
  stress: { min: 20, max: 40, label: "Stress", description: "Elevated risk signals — caution warranted, but selective opportunities emerge" },
  neutral: { min: 40, max: 60, label: "Neutral", description: "Mixed signals — no strong directional conviction from macro data" },
  optimism: { min: 60, max: 80, label: "Optimism", description: "Broad-based positive signals — momentum favors risk assets" },
  euphoria: { min: 80, max: 100, label: "Euphoria", description: "Extreme greed/complacency — historically elevated risk of correction" },
};

export const CHARACTER_LIMIT = 50000;
