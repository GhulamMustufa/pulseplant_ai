import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
    environment: process.env.NODE_ENV || "development",
    integrations: {
      database: process.env.DATABASE_URL ? "configured" : "demo_in_memory",
      ai: process.env.GEMINI_API_KEY ? "key_configured" : "deterministic_fallback",
    },
  });
}
