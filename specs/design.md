# Technical Architecture and Design: PulsePlant AI

## 1. Architecture

```mermaid
flowchart TD
  Simulator["Simulated Sensor / Optional 5G Device"] -->|"Timestamped telemetry"| Stream["Live Browser Stream / API"]
  Stream --> Telemetry["Telemetry Store + Data-Quality Validation"]
  Telemetry --> Rules["Deterministic Detection Engine"]
  Rules --> State["Pump Health, Alerts, Findings"]
  State --> LLM["Gemini / Grok / OpenRouter"]
  LLM --> Explanation["Validated Diagnostic Explanation"]
  State --> Maintenance["Maintenance Queue + Work Orders"]
  Rules --> UI["Five-Screen Next.js Interface"]
  Explanation --> UI
  Maintenance --> UI
  UI -->|"Human actions only"| WorkOrder["Technician Review / Repair / Verification"]
```

The preferred implementation is Next.js App Router with React, TypeScript, Tailwind CSS, Recharts, Next.js API routes, and local/managed lightweight storage.

The sensor stream may use polling or Server-Sent Events for the MVP. A WebSocket is unnecessary unless deployment testing demonstrates a benefit.

## 2. Core Modules

- `src/lib/telemetry.ts`: sensor schemas, sample generation, freshness, flatline, and data-quality checks.
- `src/lib/detection.ts`: baseline comparison, trend detection, scenario context, health score, severity, and risk qualification.
- `src/lib/scenarios.ts`: repeatable healthy, heatwave, startup, deterioration, sensor fault, power interruption, and recovery state.
- `src/lib/diagnostics.ts`: structured evidence assembly and deterministic fallback findings.
- `src/lib/ai.ts`: provider adapter, prompt construction, structured response validation, timeout, and fallback.
- `src/lib/maintenance.ts`: prioritisation, work-order lifecycle, recovery verification, and preventive recommendations.

The existing general-purpose `src/lib/demo-data.ts`, AI, database, and UI modules may be retained only if adapted to the PulsePlant domain. Generic starter branding must not remain in the evaluator-facing product.

## 3. Application Structure

The shared shell contains a PulsePlant brand mark, asset and building context, demo/simulation status, and responsive navigation.

### Screen 1: Operations Dashboard

- Health summary card
- Equipment/sensor status card
- Recent alert list
- Maintenance task list
- Historical health chart
- Navigation into equipment and diagnostics

### Screen 2: Equipment Intelligence

- Pump and building details
- Current readings and healthy baselines
- Temperature, vibration, and power charts
- Operating and load context
- Event timeline
- Deterioration and sensor-quality indicators

### Screen 3: AI Diagnostics

- Active finding and severity
- Detected changes
- Likely cause and alternatives
- Evidence list
- Deterioration stage
- Illustrative risk and uncertainty
- Recommended inspection actions
- Human-review status
- Deterministic fallback or AI unavailable state

### Screen 4: Maintenance Centre

- Prioritised work queue
- Off-peak recommendation
- Work-order creation and assignment
- Status progression
- Before/after readings
- Recovery criteria and outcome
- Follow-up monitoring action

### Screen 5: Live Monitoring and Scenario Lab

- Simulation controls
- Scenario selection and trigger controls
- Live telemetry and timestamps
- Connection and packet metadata
- Detection response
- AI analysis status
- Repair/recovery controls
- Honest simulated 5G label

## 4. Domain Types

```typescript
type HealthStatus = "healthy" | "warning" | "critical";
type SensorState = "normal" | "stale" | "missing" | "flatline";
type ScenarioId =
  | "healthy"
  | "heatwave"
  | "startup-spike"
  | "deterioration"
  | "sensor-disconnection"
  | "power-interruption"
  | "recovery";

interface TelemetryReading {
  timestamp: string;
  temperatureC: number | null;
  vibrationMmS: number | null;
  powerKw: number | null;
  ambientTemperatureC: number | null;
  coolingLoadPercent: number;
  pumpState: "running" | "starting" | "stopped";
  sensorQuality: Record<string, SensorState>;
  source: "simulated" | "real";
  linkMode: "simulated-5g" | "network" | "disconnected";
}

interface DetectionFinding {
  code: string;
  severity: "info" | "warning" | "critical";
  title: string;
  evidence: string[];
  likelyCause: string;
  alternatives: string[];
  healthStatus: HealthStatus;
  healthScore: number;
  illustrativeRiskWindow?: string;
  uncertainty: "low" | "medium" | "high";
  recommendedAction: string;
  humanReviewRequired: true;
}

interface WorkOrder {
  id: string;
  title: string;
  priority: "low" | "medium" | "high";
  status: "open" | "assigned" | "scheduled" | "in_progress" | "repair_complete" | "verified_closed" | "rejected" | "reopened";
  assignee?: string;
  scheduledWindow?: string;
  beforeReadings: Partial<TelemetryReading>;
  afterReadings?: Partial<TelemetryReading>;
  recoveryStatus: "pending" | "met" | "not_met";
}
```

## 5. Detection Rules

Detection must be explainable and testable:

- Evaluate data freshness before health interpretation.
- Identify heatwave context when ambient temperature and cooling load rise in an expected correlated pattern.
- Identify startup spikes only for brief, non-sustained readings.
- Identify deterioration only when abnormal vibration or load-relative power persists across multiple readings, with optional temperature drift.
- Mark flatline, stale, or missing readings as sensor/data-quality findings.
- Identify stopped/changed pump state and attribute it to a power event unless evidence confirms otherwise.
- Separate health status from sensor/network connectivity.

The health score is an illustrative operational score generated from deterministic evidence; it must not be presented as validated failure probability.

## 6. AI Integration

AI providers are restricted to explanation and work-order copy. Send only structured sensor evidence and deterministic findings.

- Validate provider JSON against a Zod schema.
- Reject unsupported certainty claims or invented readings.
- Set a bounded timeout and return a typed unavailable state on failure.
- Provide deterministic fallback findings if AI output is missing or invalid.
- Do not expose provider secrets to the browser.

The UI must label AI results clearly and preserve the deterministic finding as the source of truth.

## 7. State and Persistence

For a hackathon build, use in-memory or local state for live demo continuity and SQLite/managed storage when persisted work orders or history are required.

No authentication or administrative persistence is required.

The scenario engine should be repeatable and resettable, with deterministic seed values for pre-seeded UI states.

## 8. Visual System

- Dark-mode-first industrial SaaS design.
- Use the supplied PulsePlant P/heartbeat/leaf logo in the landing-page brand lockup, shared application shell, product overview header, and browser icon. Preserve its square aspect ratio and use consistent, compact sizing.
- High-contrast Healthy, Warning, and Critical states.
- Neutral equipment-health presentation separate from sensor connectivity.
- Real Recharts data from the scenario engine.
- Compact desktop tables and mobile card layouts.
- No fake chat, excessive gradients, decorative charts, or login wall.

## 9. Error and Fallback States

- If a provider times out, show deterministic findings and “AI service unavailable”.
- If sensor updates stop, show stale/disconnected state rather than healthy.
- If chart data is absent, show a clear loading or sensor unavailable state while retaining the rest of the dashboard.
- Invalid API input returns a typed validation response; no 500-state UI crash.

## 10. Security and Privacy

- API keys use environment variables and are server-side only.
- `.env.example` documents variable names without secrets.
- Simulated sensor payloads contain no real employee or customer information.
- External provider payloads contain only equipment IDs and aggregated sensor evidence.

## 11. Shared Journey State

Use a client application-store context as the single source of truth:

- active scenario and scenario history;
- active role (`facility-manager` or `maintenance-technician`);
- latest and historical telemetry readings;
- current detection finding and active alert codes;
- AI status and validated explanation;
- work-order status and rejection state;
- before/after readings and recovery status;
- online/disconnected telemetry state.

Pages consume the store through a provider in the application layout or a dedicated context wrapper.
Scenario Lab mutates the store; Dashboard, Equipment, Diagnostics, and Maintenance subscribe to derived state.

### Alert policy

- Deduplicate alerts by scenario/finding code.
- Clear an active alert when a healthy or recovery scenario supersedes it.
- Preserve scenario history for repeated deterioration evidence.

### Detection precedence

1. No or insufficient valid history.
2. Missing/stale/flatline/invalid sensor evidence.
3. Power interruption or stopped-pump state.
4. Startup transient.
5. Sustained deterioration.
6. Heatwave load context.
7. Healthy stable state.

### Work-order policy

- Facility manager approves or rejects a recommendation.
- Technician starts inspection and records repair completion.
- Recovery is evaluated from before/after readings by deterministic criteria.
- `repair_complete` does not imply `verified_closed`.
- `verified_closed` requires recovery `met`.
- A recurring deterioration finding creates a new or reopened work-order flag.

## 12. User-Flow Diagrams

```mermaid
flowchart TD
  Start["Sensor / Scenario"] --> Validate["Validate & assess freshness"]
  Validate -->|Invalid or stale| Unknown["Unknown / Insufficient Data"]
  Validate -->|Valid history| Detect["Context-aware detection"]
  Detect --> Diagnose["Evidence-based diagnosis"]
  Diagnose --> Risk["Illustrative risk & uncertainty"]
  Risk --> Priority["Maintenance priority"]
  Priority --> Approve["Facility-manager approval"]
  Approve -->|Reject| Monitor["Continue monitoring"]
  Approve -->|Approve| WO["Work order"]
  WO --> Technician["Technician inspection"]
  Technician --> Repair["Repair completed"]
  Repair --> Verify["Recovery verification"]
  Verify -->|Met| Close["Close + continued monitoring"]
  Verify -->|Not met| Reopen["Reopen / reassess"]
```

```mermaid
flowchart LR
  Dashboard["Operations"] --> Equipment["Equipment"]
  Dashboard --> Diagnostics["Diagnostics"]
  Dashboard --> Maintenance["Maintenance"]
  Scenario["Scenario Lab"] --> Dashboard
  Scenario --> Equipment
  Scenario --> Diagnostics
  Scenario --> Maintenance
  Diagnostics --> Maintenance
  Maintenance --> Scenario
```
