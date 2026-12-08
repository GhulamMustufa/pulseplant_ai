import { NextRequest, NextResponse } from "next/server";
import { detectionFindingSchema } from "@/lib/domain";
import { explainDiagnosticFinding } from "@/lib/ai";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "invalid", error: "No diagnostic finding payload was supplied." },
      { status: 400 },
    );
  }
  const parsed = detectionFindingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "invalid", error: "The diagnostic finding did not match the required evidence schema." },
      { status: 400 },
    );
  }

  const response = await explainDiagnosticFinding(parsed.data);
  return NextResponse.json(response);
}
