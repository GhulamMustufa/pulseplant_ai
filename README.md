# PulsePlant AI

Evidence-based predictive maintenance for a single commercial-building chiller pump.

## Demo workflow

Monitor pump health, trigger repeatable sensor scenarios, inspect deterministic evidence, create a maintenance work order, complete the repair, and verify recovery.

PulsePlant demonstrates:

- One building and one chiller pump
- Healthy, heatwave, startup, deterioration, sensor fault, and power interruption scenarios
- Deterministic sensor and maintenance logic
- Optional Gemini evidence explanations with graceful fallback
- Live simulated telemetry through Server-Sent Events
- A clearly labelled simulated 5G/IoT connectivity demonstration

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Verification

```bash
npm run test
npm run build
npx playwright test
npm run test:security
```

No real 5G or real sensor performance is claimed by the prototype. Live measurements should be recorded only after physical testing.
