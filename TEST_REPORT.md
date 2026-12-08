# PulsePlant AI Test Report

## Simulation Unit Results

- Healthy scenario starts correctly: pass
- Readings change when advancing stages: pass
- Alerts appear when configured conditions are met: pass
- Hot afternoon does not produce incorrect mechanical alert: pass
- Startup spike is handled correctly: pass
- Missing sensor data produces Unknown: pass
- Creating a task updates Maintenance Tasks: pass
- Completing a repair updates the simulation: pass
- Recovery is only verified when conditions are satisfied: pass
- Recovery not met keeps task open: pass
- Reset restores all screens to initial state: pass
- Pause stops Auto Play: pass
- Auto Play does not create duplicate timers: pass
- All screens show consistent shared data: pass

## Stage Guidance Unit Results

- Returns start prompt before demo begins: pass
- Returns next-event guidance for healthy stage: pass
- Returns inspection guidance when warning detected: pass
- Adapts maintenance-action guidance based on work-order status: pass
- Returns recovery guidance for final stage: pass

## Detection Unit Results

- Healthy operation: pass
- Heatwave context: pass
- Startup transient: pass
- Sustained deterioration: pass
- Sensor disconnection: pass
- Power interruption: pass
- Internet disconnection: pass
- Invalid sensor values: pass
- Insufficient history: pass

## Browser Journey Results

- Guest enters a healthy, clearly simulated pump overview: pass
- All five screens show seeded shared simulation data with persistent demo bar: pass
- Complete six-stage demo entirely from the dashboard without navigating away: pass
- Auto play advances from the dashboard, pauses cleanly, and reset restores shared healthy state: pass
- Optional scenarios preserve contextual and unknown-state handling: pass
- Facility manager can reject a task created from a warning: pass
- Mobile layout keeps the overview readable: pass
- Responsive product views captured: pass

## Quality Gates

- Vitest: 41 tests passed (7 test files)
- Production build: passed (0 TypeScript errors)
- Playwright: 8 browser journeys passed
- Semgrep: 0 findings across 48 source files
- IDE diagnostics: 0 errors/warnings

Run the following commands to refresh this report:

```bash
npm run test
npm run build
npx playwright test
npm run test:security
```
