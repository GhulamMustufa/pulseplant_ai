import { NextRequest } from "next/server";
import { generateScenarioReadings, ScenarioId } from "@/lib/scenarios";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const scenario = request.nextUrl.searchParams.get("scenario") as ScenarioId | null;
  const activeScenario: ScenarioId =
    scenario && [
      "healthy",
      "heatwave",
      "startup-spike",
      "deterioration",
      "sensor-disconnection",
      "power-interruption",
      "recovery",
      "internet-disconnection",
      "invalid-values",
      "insufficient-history",
    ].includes(scenario)
      ? scenario
      : "healthy";

  const encoder = new TextEncoder();
  let interval: ReturnType<typeof setInterval> | undefined;
  let packetNumber = 0;

  const stream = new ReadableStream({
    start(controller) {
      const sendPacket = () => {
        packetNumber += 1;
        const readings = generateScenarioReadings(activeScenario);
        const reading = readings[readings.length - 1];
        const data = JSON.stringify({
          packetNumber,
          timestamp: new Date().toISOString(),
          source: "simulated",
          linkMode: reading.linkMode,
          reading,
        });
        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
      };

      sendPacket();
      interval = setInterval(sendPacket, 2000);
    },
    cancel() {
      if (interval) clearInterval(interval);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
