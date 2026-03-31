import { z } from "zod";

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format").describe("Date in YYYY-MM-DD format");

export const ListIndicatorsSchema = z.object({
  source: z.enum(["all", "fred", "yahoo", "alternative_me", "truflation"]).default("all").describe("Filter indicators by data source"),
}).strict();
export type ListIndicatorsInput = z.infer<typeof ListIndicatorsSchema>;

export const FetchSeriesSchema = z.object({
  indicators: z.array(z.string()).min(1).max(15).describe("Array of indicator keys"),
  start_date: dateString.default(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 1); return d.toISOString().split("T")[0]; }).describe("Start date (default: 1 year ago)"),
  end_date: dateString.default(() => new Date().toISOString().split("T")[0]).describe("End date (default: today)"),
  response_format: z.enum(["json", "markdown"]).default("markdown").describe("Output format"),
}).strict();
export type FetchSeriesInput = z.infer<typeof FetchSeriesSchema>;

export const FetchSnapshotSchema = z.object({
  indicators: z.array(z.string()).default([]).describe("Indicator keys (empty = all)"),
  response_format: z.enum(["json", "markdown"]).default("markdown").describe("Output format"),
}).strict();
export type FetchSnapshotInput = z.infer<typeof FetchSnapshotSchema>;

export const ComputeRegimeSchema = z.object({
  lookback_days: z.number().int().min(30).max(3650).default(365).describe("Z-score lookback window in days"),
  indicators: z.array(z.string()).default([]).describe("Indicator keys (empty = all)"),
  response_format: z.enum(["json", "markdown"]).default("markdown").describe("Output format"),
}).strict();
export type ComputeRegimeInput = z.infer<typeof ComputeRegimeSchema>;

export const CorrelationSchema = z.object({
  indicators: z.array(z.string()).min(2).max(10).describe("Indicator keys to correlate"),
  start_date: dateString.default(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 1); return d.toISOString().split("T")[0]; }).describe("Start date"),
  end_date: dateString.default(() => new Date().toISOString().split("T")[0]).describe("End date"),
  response_format: z.enum(["json", "markdown"]).default("markdown").describe("Output format"),
}).strict();
export type CorrelationInput = z.infer<typeof CorrelationSchema>;
