# macro-regime-mcp-server

MCP server providing macro economic indicators, a composite regime score, and correlation analysis.

## Indicators (14 total)

| Source | Indicators |
|--------|-----------|
| **FRED** | S&P 500, VIX, 2Y/10Y Treasury Yields, Yield Spread, Unemployment Claims, Fed Funds Rate, Consumer Sentiment, Policy Uncertainty |
| **Yahoo Finance** | Bitcoin (USD), Gold Futures, US Dollar Index (DXY) |
| **Alternative.me** | Crypto Fear & Greed Index |
| **Truflation** | Real-time US CPI |

## Tools

- **macro_list_indicators** — List all available indicators with keys and metadata
- **macro_fetch_series** — Fetch historical time series for 1-15 indicators
- **macro_fetch_snapshot** — Dashboard snapshot with latest values and 1D/1W/1M changes
- **macro_compute_regime** — Composite Macro Regime Score (0-100: Crisis → Euphoria)
- **macro_correlation_matrix** — Pearson correlations between 2-10 indicators

## Setup

### 1. Get a FRED API Key (free)

Sign up at https://fred.stlouisfed.org/docs/api/api_key.html

### 2. Install & Build

```bash
cd macro-regime-mcp-server
npm install
npm run build
```

### 3. Configure in Claude Desktop / Claude Code

Add to your MCP config (`claude_desktop_config.json` or `.claude/settings.json`):

```json
{
  "mcpServers": {
    "macro-regime": {
      "command": "node",
      "args": ["/absolute/path/to/macro-regime-mcp-server/dist/index.js"],
      "env": {
        "FRED_API_KEY": "your_fred_api_key_here"
      }
    }
  }
}
```

### Optional: Truflation API Key

For real-time CPI data from Truflation, add `TRUFLATION_API_KEY` to the env block. Sign up at https://truflation.com.

## Verify

```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | FRED_API_KEY=test node dist/index.js
```

## Regime Score Scale

| Score | Label | Interpretation |
|-------|-------|----------------|
| 0-20 | Crisis | Multiple stress indicators converging — best long-term entry points |
| 20-40 | Stress | Elevated risk — caution warranted, selective opportunities |
| 40-60 | Neutral | Mixed signals — no strong directional conviction |
| 60-80 | Optimism | Broad positive signals — momentum favors risk assets |
| 80-100 | Euphoria | Extreme greed/complacency — elevated correction risk |
