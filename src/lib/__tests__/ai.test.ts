import { describe, it, expect } from "vitest";
import { executeAgentWorkflow, explainDiagnosticFinding } from "../ai";
import { detectPumpCondition } from "../detection";
import { generateScenarioReadings } from "../scenarios";

describe("AI Engine Unit Tests", () => {
  it("reports the unimplemented agent workflow as simulated", async () => {
    const result = await executeAgentWorkflow("Analyze market telemetry");
    expect(result.status).toBe("simulated_success");
    expect(result.output).toContain("no provider request was made");
    expect(result.timestamp).toBeDefined();
  });

  it("returns a clear unavailable state for evidence explanation without an API key", async () => {
    const previousKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const finding = detectPumpCondition(generateScenarioReadings("deterioration"), Date.parse("2026-12-08T06:32:18Z"));
    const result = await explainDiagnosticFinding(finding);
    if (previousKey) process.env.GEMINI_API_KEY = previousKey;

    expect(result.status).toBe("unavailable");
    expect(result.explanation).toBeNull();
  });
});
