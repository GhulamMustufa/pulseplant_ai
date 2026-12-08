# PulsePlant AI Test Report

## Autonomous Data-Streaming Simulation

- Starts in idle state with healthy baseline readings: pass
- Starts streaming data automatically when demo begins: pass
- Data-tick produces new readings with higher vibration (deterioration curve): pass
- Auto-pauses stream when deterioration warning is detected: pass
- Data-tick does nothing when not streaming (after auto-pause): pass
- Heatwave scenario produces HEATWAVE_LOAD, not a mechanical alert: pass
- Startup spike is handled as transient, not a fault: pass
- Sensor disconnection produces Unknown status: pass
- Power interruption detected correctly: pass
- Creating a task updates Maintenance Tasks: pass
- Completing a repair moves to recovery verification: pass
- Recovery verified and work order closed when criteria met: pass
- Recovery not met keeps task open: pass
- Pause stream stops auto-flow, resume restarts it: pass
- Reset restores healthy baseline, clears tasks and events: pass
- All screens share consistent readings, finding, and events: pass
- previousFindingCode changes when detection transitions: pass

## Stage Guidance Unit Results

- Returns start prompt before demo begins: pass
- Returns monitoring guidance during streaming stage: pass
- Returns inspection guidance when warning detected: pass
- Adapts repair-pending guidance based on work-order status: pass
- Returns recovery guidance for verification stage: pass

## Detection Reasoning Trace Results

- Produces multi-step trace for healthy readings: pass
- Shows context-aware reasoning for heatwave: pass
- Shows trend analysis and pattern matching for deterioration: pass
- Shows data quality rejection for sensor disconnection: pass
- Shows startup transient reasoning correctly: pass

## Predictive Forecast Results

- Returns empty for insufficient readings: pass
- Produces forecasts for all three metrics: pass
- Identifies vibration as above threshold in deterioration: pass
- getTopForecast returns the most actionable forecast: pass
- Reports stable trends for healthy readings: pass

## Browser Journey Results

- Guest enters a healthy, clearly simulated pump overview: pass
- All five screens show shared simulation data with persistent demo bar: pass
- Dashboard shows live reasoning trace and predictive forecast after starting: pass
- Data auto-flows and detection engine fires warning without manual button clicks: pass
- Complete full demo: auto-flow warning → create task → repair → verify recovery: pass
- Pause stream stops auto-flow, resume restarts it, reset clears everything: pass
- Optional scenarios preserve contextual and unknown-state handling: pass
- Facility manager can reject a task created from a warning: pass
- Mobile layout keeps the overview readable: pass
- Responsive product views captured: pass

## Quality Gates

- Vitest: 56 tests passed (8 test files)
- Production build: passed (0 TypeScript errors)
- Playwright: 10 browser journeys passed
- Semgrep: 0 findings across 50 source files
- IDE diagnostics: 0 errors/warnings

Run the following commands to refresh this report:

```bash
npm run test
npm run build
npx playwright test
npm run test:security
```
