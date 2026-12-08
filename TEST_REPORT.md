# PulsePlant AI Test Report

## Automated Unit Results

- Healthy operation: pass
- Heatwave context: pass
- Startup transient: pass
- Sustained deterioration: pass
- Sensor disconnection: pass
- Power interruption: pass
- Internet disconnection: pass
- Invalid sensor values: pass
- Insufficient history: pass
- Recovery verification: pass
- Partial or unchanged repair: pass
- Alert deduplication: pass
- Recurring deterioration: pass

## Browser Journey Results

- Guest entry to Building Overview: pass
- Five-screen navigation: pass
- Deterioration scenario to Maintenance: pass
- Maintenance repair and recovery verification: pass
- Invalid, disconnected, and insufficient-history edge scenarios: pass
- Facility-manager recommendation rejection: pass

## Quality Gates

- Vitest: 23 tests passed
- Production build: passed
- Playwright: 8 browser journeys passed
- Semgrep: 0 findings across 43/44 source files
- UX Playwright: 8 browser journeys including mobile layout

Run the following commands to refresh this report:

```bash
npm run test
npm run build
npx playwright test
npm run test:security
```
