# Requirements Specification: PulsePlant AI

> **Version:** 1.0.0
>
> **Status:** Approved for MVP implementation
> **Hackathon:** AI NXT 2026 — Challenge 04: Resilient Infrastructure and Equipment

## 1. Executive Summary

PulsePlant AI monitors one commercial-building chiller pump, combines timestamped telemetry with deterministic detection rules, explains findings with optional AI-generated prose, and supports a complete maintenance-to-recovery workflow.

The MVP must help facility managers and technicians understand pump health, separate real deterioration from normal operating changes or sensor faults, prioritise inspections, and verify post-repair recovery.

## 2. Target Personas

- **Facility manager:** Needs an immediate view of asset health, operational impact, and active maintenance.
- **Building engineer:** Needs trend, sensor, and event context to diagnose the pump.
- **Preventive maintenance technician:** Needs a prioritised inspection action, maintenance window, work-order status, and before/after readings.

## 3. MVP Scope

The prototype covers:

- One commercial building.
- One chiller pump asset.
- One simulated sensor system.
- Five application screens.
- Six repeatable demonstration scenarios.
- One complete maintenance and recovery journey.
- One evidence-based AI diagnostic workflow.
- A clearly labelled simulated or real 5G/IoT connectivity demonstration.

The MVP does not include full building-management controls, a digital twin, multi-asset management, electrical switching, breaker control, autonomous maintenance, billing, or user administration.

## 4. Functional Requirements

### FR-1: One-click guest access

- The interactive experience has no login, email verification, OTP, or payment blocker.
- The dashboard immediately renders realistic pre-seeded pump, sensor, alert, and task data.
- The guest entry point is labelled clearly for judges and navigates directly to the demo.

### FR-2: Operations dashboard

- Display building name and pump asset identification.
- Display overall health score and Healthy, Warning, or Critical status.
- Display temperature, vibration, power consumption, operating status, connectivity, and last telemetry timestamp separately.
- Display recent alerts, current maintenance tasks, and the historical health trend.
- Provide navigation to equipment intelligence, diagnostics, maintenance, and live monitoring.
- Never infer healthy equipment when sensor data is stale or missing.

### FR-3: Equipment intelligence

- Display pump details, sensor readings, operating condition, load context, event timeline, and data-quality information.
- Use application telemetry to render temperature, vibration, and power charts.
- Compare current readings with a healthy baseline and show deterioration trends.
- Preserve timestamps and sensor freshness for every charted reading.

### FR-4: Deterministic detection and health

- Validate readings and identify stale timestamps, missing values, and flatlined sensors.
- Perform baseline comparison, sustained-trend analysis, context-aware anomaly detection, and health scoring locally.
- Distinguish deterioration from normal heatwave load, startup spikes, power interruption, and sensor failure.
- An alert is emitted only when the evidence persists or exceeds the defined scenario threshold.
- A LLM must not calculate health, confidence, alert severity, or maintenance priority.

### FR-5: AI diagnostics

- Send structured telemetry evidence and deterministic findings to the AI provider.
- Generate technician-friendly likely-cause summaries, supporting evidence, alternative causes, inspection actions, and preventive recommendations.
- Require structured or schema-valid AI output; validate provider responses before display.
- Mark AI output as illustrative and non-authoritative.
- If the provider is unavailable, display deterministic findings and a clear “AI service unavailable” state.
- Never fabricate readings or claim repairs are authorised.

### FR-6: Maintenance centre

- Maintain a prioritised maintenance queue with priority, reason, risk, operational impact, and suggested inspection action.
- Recommend an off-peak maintenance window using synthetic building operating context.
- Support creating a work order, assigning a technician, and changing work-order status.
- Show an explicit scheduled state after a facility manager schedules an inspection; this action does not represent physical maintenance.
- Support repair completion and before/after reading comparison.
- Close a work order only when recovery criteria are met.
- Recommend continued monitoring after recovery.

### FR-7: Live simulation and scenario lab

- Start, pause, and reset a timestamped sensor simulation.
- Display simulated connection status, packet timestamps, data age, and 5G role labels honestly.
- Allow repeatable selection and triggering of healthy, heatwave, startup spike, deterioration, sensor disconnection, and power interruption scenarios.
- Trigger detection, diagnosis, alerts, and maintenance workflow actions from scenario events.
- Support a repair/recovery simulation.
- Clearly identify data and connectivity as simulated unless real 5G or sensor tests are performed.

### FR-8: Recovery verification

- Return readings toward the healthy baseline after a completed repair simulation.
- Compare before and after temperature, vibration, and power readings.
- Apply deterministic recovery criteria and display whether recovery is met, pending, or not met.
- Preserve follow-up monitoring as a maintenance recommendation.

## 5. Scenario Acceptance Criteria

### Healthy operation

- Stable readings produce a Healthy state and a stable health score.
- No unnecessary deterioration alert is created.

### Afternoon heatwave

- Increased ambient temperature and cooling load are recognised as expected operating context.
- Pump health is not automatically classified as mechanical deterioration.
- The explanation identifies load-related evidence.

### Startup spike

- A short power or vibration surge is identified as transient.
- No immediate deterioration alert is raised.
- Monitoring continues to subsequent readings.

### Gradual deterioration

- Sustained vibration increase, power increase relative to load, and possible temperature drift raise Warning or Critical status.
- Supporting sensor evidence, possible mechanical cause, uncertainty, and an inspection action are displayed.
- An estimated risk window is illustrative only.

### Sensor disconnection or flatline

- Missing, stale, or identical sensor readings produce a data-quality warning.
- The affected sensor is identified.
- The system does not claim that missing data proves equipment health.
- A sensor connection check is recommended.

### Power interruption

- The pump stop or operating-state change is recognised as a power event.
- The event is not presented as confirmed mechanical failure.
- Power restoration and operating status checks are recommended.

## 6. Data and Output Contracts

Use strict TypeScript types and runtime Zod schemas for telemetry, sensor-quality findings, detection findings, diagnoses, work orders, and scenario state.

Required display values must include:

- asset and building identifiers;
- timestamped temperature, vibration, power, ambient temperature, cooling load, and pump state;
- sensor freshness and connectivity state;
- health score, health status, and evidence;
- alert severity and detected changes;
- likely root cause, alternatives, and uncertainty;
- maintenance priority and work-order state;
- before/after readings and recovery state.

## 7. 5G Demonstration Requirements

- The demo must explain that timestamped sensor readings travel through a live telemetry path to the detection engine.
- The interface must show an architecture label for the 5G/IoT segment and observed packet timing when testing is performed.
- Simulated connectivity must be labelled “SIMULATED 5G LINK”.
- Real 5G performance may be claimed only for measurements actually observed.
- The benefits of timely connectivity are continuous visibility, faster alert delivery, remote access, and maintenance coordination.

## 8. AI Fallback and Safety

- External AI failures fall back to deterministic findings without a crash.
- The UI must display a demo badge when simulated data or fallback logic is active.
- The system is advisory; it does not activate pumps or electrical systems.
- Human technicians review findings and perform physical maintenance.
- The app must not claim validated failure-prediction accuracy, a guaranteed failure date, or real-world savings.

## 9. Non-Functional Requirements

- Initial evaluator load should remain below 1.5 seconds on modest desktop/mobile connections where locally measurable.
- Detection and scenario responses should complete under 2 seconds.
- No secrets or API keys may be hardcoded in source control.
- Use responsive desktop/mobile layouts with accessible status contrast.
- Critical algorithms require Vitest coverage.
- The full journey requires a Playwright smoke test.
- The production build must compile with zero TypeScript errors.

## 10. Complete Journey and Edge-Case Requirements

### Journey state

- The Scenario Lab is the source for the active scenario and selected role.
- All five application screens consume the same in-browser application state.
- Scenario changes update telemetry, finding, health, alerts, diagnostics, and maintenance context.
- Work-order state is shared between Scenario Lab, Diagnostics, and Maintenance Centre.

### User roles

- Facility manager may review alerts and diagnostics, approve a maintenance work order, and monitor recovery.
- Maintenance technician may inspect, record repair completion, and confirm recovery evidence.
- Role switching is a simple demonstration selector, not authentication.
- Human approval is required for every physical maintenance recommendation.

### Health semantics

- Valid healthy readings produce `Healthy`.
- Sustained deterioration produces `Warning` or `Critical`.
- Heatwave and startup scenarios produce contextual `Healthy/Stable` findings rather than mechanical deterioration.
- Missing, stale, flatlined, invalid, or insufficient readings produce `Unknown / Insufficient Data`, never Healthy.

### Edge-case rules

- Internet or SSE disconnection pauses live updates and shows a disconnected state.
- Invalid sensor values are rejected and attributed to affected sensors.
- Missing history does not create a risk window or validated trend claim.
- Repeated alerts are deduplicated by finding code while the underlying condition remains active.
- Power interruption and data-quality events take precedence over mechanical deterioration when evidence is incomplete or the pump is stopped.
- Rejected maintenance recommendations remain rejected and do not create a work order.
- Repair completion alone does not close a work order; only verified recovery may close it.
- If readings recur toward the abnormal trend after closure, create a recurring-deterioration finding.
- AI failure or invalid AI output retains deterministic findings and displays AI unavailable.

### Scenario implementation

- Healthy, heatwave, startup, deterioration, sensor disconnection, power interruption, and recovery must be repeatable and resettable.
- A power interruption may progress to pump restart; restarted readings then return to Healthy or remain under maintenance based on evidence.
- Repeated deterioration after a closed work order must show recurrence.
