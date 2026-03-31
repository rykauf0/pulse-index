# macro-regime-mcp-server

MCP server providing macro economic indicators, a composite regime score, and correlation analysis. Supports both **stdio** (local) and **HTTP** (hosted) transports.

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
- **macro_compute_regime** — Composite Macro Regime Score (0-100: Crisis -> Euphoria)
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

### Optional: Truflation API Key

For real-time CPI data from Truflation, add `TRUFLATION_API_KEY` to the env block. Sign up at https://truflation.com.

## Running

### HTTP Server (hosted / shared)

```bash
FRED_API_KEY=your_key npm start
```

The server listens on port 3001 by default (override with `PORT` env var):
- `POST /mcp` — MCP Streamable HTTP endpoint
- `GET /health` — Health check

### Stdio (local only)

```bash
FRED_API_KEY=your_key npm run start:stdio
```

## Deployment

### Docker

```bash
docker build -t macro-regime-mcp-server .
docker run -p 3001:3001 -e FRED_API_KEY=your_key macro-regime-mcp-server
```

### Railway / Render / Fly.io

Set these environment variables:
- `FRED_API_KEY` (required)
- `TRUFLATION_API_KEY` (optional)
- `PORT` (set by platform automatically)
- `CORS_ORIGIN` (optional, defaults to `*`)

The `npm start` command runs the HTTP server — most platforms will detect this automatically.

## MCP Client Configuration

### Remote (HTTP) — for shared/hosted servers

```json
{
  "mcpServers": {
    "macro-regime": {
      "url": "https://your-deployment.example.com/mcp"
    }
  }
}
```

### Local (stdio)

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

## Verify

```bash
# Stdio
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | FRED_API_KEY=test node dist/index.js

# HTTP
FRED_API_KEY=test npm start &
curl http://localhost:3001/health
```

## Regime Score Scale

| Score | Label | Interpretation |
|-------|-------|----------------|
| 0-20 | Crisis | Multiple stress indicators converging — best long-term entry points |
| 20-40 | Stress | Elevated risk — caution warranted, selective opportunities |
| 40-60 | Neutral | Mixed signals — no strong directional conviction |
| 60-80 | Optimism | Broad positive signals — momentum favors risk assets |
| 80-100 | Euphoria | Extreme greed/complacency — elevated correction risk |
