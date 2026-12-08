import { describe, expect, it } from "vitest";
import { buildReasoningTrace, buildTrendForecast, getTopForecast } from "../reasoning";
import { detectPumpCondition } from "../detection";
import { baseReading, generateScenarioReadings } from "../scenarios";

describe("detection reasoning trace", () => {
  it("produces a multi-step reasoning trace for healthy readings", () => {
    const readings = generateScenarioReadings("healthy");
    const finding = detectPumpCondition(readings);
    const trace = buildReasoningTrace(readings, finding);
    expect(trace.steps.length).toBeGreaterThan(2);
    expect(trace.steps[0].label).toBe("Data freshness");
    expect(trace.conclusion).toContain("normally");
  });

  it("shows context-aware reasoning for heatwave (not a mechanical fault)", () => {
    const readings = generateScenarioReadings("heatwave");
    const finding = detectPumpCondition(readings);
    const trace = buildReasoningTrace(readings, finding);
    const contextStep = trace.steps.find((s) => s.label.includes("ambient"));
    expect(contextStep).toBeDefined();
    expect(contextStep!.detail).toContain("elevated-load");
    expect(trace.conclusion).toContain("heatwave");
  });

  it("shows trend analysis and pattern matching for deterioration", () => {
    const readings = generateScenarioReadings("deterioration");
    const finding = detectPumpCondition(readings);
    const trace = buildReasoningTrace(readings, finding);
    const trendStep = trace.steps.find((s) => s.label === "Trend analysis");
    expect(trendStep).toBeDefined();
    expect(trendStep!.detail).toContain("Vibration increased");
    const patternStep = trace.steps.find((s) => s.label === "Pattern matching");
    expect(patternStep).toBeDefined();
    expect(patternStep!.detail).toContain("bearing wear");
    expect(trace.conclusion).toContain("Warning detected");
  });

  it("shows data quality rejection for sensor disconnection", () => {
    const readings = generateScenarioReadings("sensor-disconnection");
    const finding = detectPumpCondition(readings);
    const trace = buildReasoningTrace(readings, finding);
    const rejectStep = trace.steps.find((s) => s.status === "reject");
    expect(rejectStep).toBeDefined();
    expect(trace.conclusion).toContain("Cannot assess");
  });

  it("shows startup transient reasoning correctly", () => {
    const readings = generateScenarioReadings("startup-spike");
    const finding = detectPumpCondition(readings);
    const trace = buildReasoningTrace(readings, finding);
    const startupStep = trace.steps.find((s) => s.label === "Startup transient");
    expect(startupStep).toBeDefined();
    expect(startupStep!.detail).toContain("normal motor startup");
    expect(trace.conclusion).toContain("startup spike resolved");
  });
});

describe("predictive trend forecast", () => {
  it("returns empty for insufficient readings", () => {
    const readings = [baseReading()];
    const forecasts = buildTrendForecast(readings);
    expect(forecasts).toHaveLength(0);
  });

  it("produces forecasts for all three metrics with sufficient data", () => {
    const readings = generateScenarioReadings("deterioration");
    const forecasts = buildTrendForecast(readings);
    expect(forecasts).toHaveLength(3);
    expect(forecasts.map((f) => f.metric)).toContain("vibration");
    expect(forecasts.map((f) => f.metric)).toContain("power");
    expect(forecasts.map((f) => f.metric)).toContain("temperature");
  });

  it("identifies vibration as above threshold in the deterioration scenario", () => {
    const readings = generateScenarioReadings("deterioration");
    const forecasts = buildTrendForecast(readings);
    const vibForecast = forecasts.find((f) => f.metric === "vibration");
    expect(vibForecast).toBeDefined();
    expect(vibForecast!.current).toBeGreaterThan(vibForecast!.threshold);
  });

  it("getTopForecast returns the most actionable forecast", () => {
    const readings = generateScenarioReadings("deterioration");
    const forecasts = buildTrendForecast(readings);
    const top = getTopForecast(forecasts);
    expect(top).not.toBeNull();
    // For deterioration, vibration should be the top concern
    expect(top!.summary).toBeTruthy();
  });

  it("reports stable trends for healthy readings", () => {
    const readings = generateScenarioReadings("healthy");
    const forecasts = buildTrendForecast(readings);
    const vibForecast = forecasts.find((f) => f.metric === "vibration");
    expect(vibForecast).toBeDefined();
    expect(vibForecast!.cyclesToThreshold).toBeNull();
    expect(vibForecast!.summary).toContain("stable");
  });
});
