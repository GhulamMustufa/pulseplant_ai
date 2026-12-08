# Ordered Implementation Tasks: PulsePlant AI

> **Execution Protocol:** Complete and verify each dependency before starting the next task. Do not expand beyond the five-screen MVP.

## Phase 1: Domain Foundation

- [x] **Task 1.1: Replace starter branding**
  - Update the landing page and shell to PulsePlant AI.
  - Provide a 1-click “Explore Interactive Demo” entry point.
  - Remove generic hackathon-engine content.
  - **Acceptance:** Evaluators reach a pre-seeded pump dashboard with no authentication.

- [x] **Task 1.2: Define domain data contracts**
  - Add telemetry, sensor-quality, detection, diagnosis, scenario, and work-order TypeScript types.
  - Add Zod runtime validation.
  - **Acceptance:** Invalid inputs and malformed AI responses are rejected with typed results.

- [x] **Task 1.3: Seed realistic pre-demo data**
  - Seed one building and pump.
  - Seed healthy readings, alerts, tasks, event timeline, and maintenance history.
  - **Acceptance:** No screen contains an empty primary state on initial demo load.

## Phase 2: Deterministic Engine

- [x] **Task 2.1: Implement telemetry validation**
  - Handle missing, stale, repeated, disconnected, and normal readings.
  - Track last received timestamp and affected sensor.
  - **Acceptance:** Flatline/missing/stale tests pass and sensor connectivity is separate from equipment health.

- [x] **Task 2.2: Implement detection rules**
  - Implement health scoring, heatwave context, startup suppression, sustained deterioration, power interruption, and sensor faults.
  - **Acceptance:** All six scenario detections match the requirements specification.

- [x] **Task 2.3: Implement maintenance and recovery logic**
  - Implement priority, scheduling, work-order lifecycle, before/after comparisons, and recovery criteria.
  - **Acceptance:** A work order cannot close before deterministic recovery criteria are met.

- [x] **Task 2.4: Add Vitest coverage**
  - Cover healthy, heatwave, startup, deterioration, sensor fault, power interruption, and recovery paths.
  - **Acceptance:** `npm run test` passes with no critical algorithm untested.

## Phase 3: Five Application Screens

- [x] **Task 3.1: Build the shared responsive shell**
  - Add five-screen navigation and mobile layout.
  - Add health, demo, and 5G/sensor mode badges.
  - **Acceptance:** Navigation works on desktop and mobile.

- [x] **Task 3.2: Build the operations dashboard**
  - Add health score/status, readings, connectivity, timestamp, alerts, tasks, and health trend.
  - **Acceptance:** Health and sensor/network status remain visually and semantically distinct.

- [x] **Task 3.3: Build equipment intelligence**
  - Add asset details, real chart data, baselines, load context, event timeline, and sensor quality.
  - **Acceptance:** Temperature, vibration, and power charts are backed by scenario state.

- [x] **Task 3.4: Build AI diagnostics**
  - Add active findings, evidence, likely cause, alternatives, uncertainty, inspection actions, and human-review status.
  - **Acceptance:** UI does not display invented readings or unconditional AI certainty.

- [x] **Task 3.5: Build maintenance centre**
  - Add queue, priority/reason, off-peak window, assignment, lifecycle, repair, and recovery verification.
  - **Acceptance:** Complete maintenance and recovery journey is usable end-to-end.

- [x] **Task 3.6: Build live monitoring and scenario lab**
  - Add start/pause/reset, scenario controls, timestamps, event timeline, detection response, diagnosis, and repair trigger.
  - **Acceptance:** All six scenarios and recovery can be triggered repeatedly and reset.

## Phase 4: AI and Telemetry Integration

- [x] **Task 4.1: Add an evidence-only AI adapter**
  - Send structured findings to one configured provider.
  - Validate output and hide secrets.
  - **Acceptance:** Invalid or unavailable provider output degrades to deterministic content.

- [x] **Task 4.2: Add live simulation**
  - Generate timestamped telemetry on a startable/pauseable stream.
  - Show packet timestamps and simulated 5G/network status.
  - **Acceptance:** Dashboard readings update and detection responds without manual page refresh.

- [x] **Task 4.3: Implement optional real sensor/network labels**
  - Clearly preserve source and link mode in telemetry.
  - **Acceptance:** The UI never represents simulated 5G as real 5G performance.

## Phase 5: Quality and Submission

- [x] **Task 5.1: Run security scanning**
  - Run `npm run test:security`.
  - **Acceptance:** No hardcoded secrets or unsafe secret exposure is reported.

- [x] **Task 5.2: Run unit and build validation**
  - Run `npm run test` and `npm run build`.
  - **Acceptance:** Tests and build pass with zero TypeScript errors.

- [x] **Task 5.3: Run Playwright journey tests**
  - Test guest entry, scenario triggering, diagnostics, work-order creation, repair, and recovery.
  - **Acceptance:** Full journey completes without uncaught browser errors.

- [x] **Task 5.4: Update submission assets**
  - Update `SUBMISSION.md`, the README, architecture proof, and presentation with actual implemented behavior.
  - **Acceptance:** Claims match tested measurements and no simulated 5G claim is overstated.

## Phase 6: Complete User Journeys and Edge Cases

- [x] **Task 6.1: Upgrade shared application state**
  - Add active scenario, role, telemetry, finding, alerts, work order, AI status, and connectivity state.
  - **Acceptance:** Scenario changes are visible across every routed screen.

- [x] **Task 6.2: Implement unknown and insufficient-history states**
  - Add invalid value, stale value, missing value, flatline, disconnection, and insufficient-history findings.
  - Never show equipment as Healthy for invalid or missing evidence.
  - **Acceptance:** Unit tests cover unknown states and invalid sensor values.

- [x] **Task 6.3: Implement role-based maintenance actions**
  - Add facility-manager approval/rejection.
  - Add technician start, repair, and recovery-confirm actions.
  - **Acceptance:** Rejection creates no work order and repair cannot close without recovery.

- [x] **Task 6.4: Implement alert and recurrence policy**
  - Deduplicate repeated alerts.
  - Clear stale alerts after recovery or healthy context.
  - Detect recurrence after prior closure.
  - **Acceptance:** Unit tests cover deduplication and recurrence.

- [x] **Task 6.5: Expand scenario edge coverage**
  - Add repeatable power restoration/restart, internet disconnection, invalid values, insufficient history, and repair-not-recovered states.
  - **Acceptance:** Vitest and browser tests exercise happy paths and critical edges.

- [x] **Task 6.6: Document and report complete journeys**
  - Add user-flow diagrams, screen navigation, scenario plan, edge rules, and test report.
  - **Acceptance:** A test report contains pass/fail status for all required scenarios and edges.
