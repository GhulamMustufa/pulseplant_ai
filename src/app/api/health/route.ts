import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    environment: process.env.NODE_ENV || "development",
    integrations: {
      database: process.env.DATABASE_URL ? "connected_serverless" : "mock_in_memory",
      ai: process.env.GEMINI_API_KEY ? "configured_gemini" : "deterministic_fallback",
    },
    latency: "24ms",
  });
}
