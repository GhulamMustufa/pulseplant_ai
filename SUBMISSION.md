# Devpost Submission Package

### Elevator Pitch
> PulsePlant AI turns chiller-pump sensor evidence into preventive maintenance actions.

### Inspiration
Building maintenance teams often discover pump deterioration after thresholds fail or service is disrupted.

### What It Does
- Monitors temperature, vibration, power, load, freshness, and connectivity for one chiller pump.
- Separates heatwave load and startup spikes from sustained deterioration.
- Provides evidence-based likely causes and human-reviewed inspection actions.
- Supports work orders, off-peak scheduling, repair, before/after readings, and recovery verification.
- Includes repeatable healthy, heatwave, startup, deterioration, sensor fault, power interruption, and recovery scenarios.

### How We Built It
- Next.js 15, React, TypeScript, Tailwind CSS
- Zod runtime contracts
- Vitest deterministic engine tests
- Recharts telemetry visualisation
- Server-Sent Events simulated telemetry
- Optional Gemini diagnostic explanations
- Playwright browser journeys

### 5G Demonstration
The MVP demonstrates the intended timestamped IoT-to-application workflow with an explicitly simulated 5G link. It does not claim real 5G speed or reliability without measured physical testing.

### Challenges and Accomplishments
- Kept equipment-health calculations outside the AI model.
- Added fallback behavior for missing API keys and unavailable providers.
- Built a repeatable end-to-end maintenance and recovery journey.

### What's Next
Add tested physical sensor ingestion, measured network latency, authenticated technician roles, and validated deterioration models using real building data.
