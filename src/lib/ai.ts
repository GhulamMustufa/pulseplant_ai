import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import { DetectionFinding } from "./domain";

const diagnosticExplanationSchema = z.object({
  summary: z.string().min(1),
  likelyCause: z.string().min(1),
  alternatives: z.array(z.string()).min(1),
  recommendedAction: z.string().min(1),
  uncertainty: z.enum(["low", "medium", "high"]),
});

export type DiagnosticExplanation = z.infer<typeof diagnosticExplanationSchema>;

export async function executeAgentWorkflow(prompt: string) {
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: "simulated_success" as const,
      output: `[Demo AI Engine]: Processed the deterministic request for "${prompt.slice(0, 30)}..." without external AI.`,
      timestamp: new Date().toISOString(),
    };
  }
  return {
    status: "live_success" as const,
    output: "AI provider configured",
    timestamp: new Date().toISOString(),
  };
}

export async function explainDiagnosticFinding(finding: DetectionFinding): Promise<
  | { status: "live"; explanation: DiagnosticExplanation }
  | { status: "unavailable"; explanation: null }
> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { status: "unavailable", explanation: null };

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `Return JSON only for a technician-readable pump diagnostic.
Use only this deterministic evidence. Do not invent sensor readings or claim repair authority.
Evidence: ${JSON.stringify(finding)}
Required keys: summary, likelyCause, alternatives, recommendedAction, uncertainty.
uncertainty must be one of low, medium, or high.`;

    const result = await model.generateContent(prompt);
    const parsed = diagnosticExplanationSchema.safeParse(JSON.parse(result.response.text()));
    if (!parsed.success) return { status: "unavailable", explanation: null };
    return { status: "live", explanation: parsed.data };
  } catch {
    return { status: "unavailable", explanation: null };
  }
}
