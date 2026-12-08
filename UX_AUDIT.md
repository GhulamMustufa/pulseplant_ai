# PulsePlant AI UX Audit

## Already good

- The application has a focused one-pump, one-building scope.
- Shared application state connects scenario selection to the dashboard and maintenance views.
- Deterministic detection is separate from optional AI explanations.
- Simulated data and human-review requirements are clearly represented.
- The existing five routes and dark-mode design system can be reused.

## Needed improvement

- The landing page explained features before clearly explaining the building-maintenance problem.
- Navigation used technical or generic names such as "Operations Dashboard", "Equipment Intelligence", and "AI Diagnostics".
- Status and alert language used Warning/Critical instead of plain, consistent Health statuses.
- Several headings used "deterioration", "telemetry", "root cause", and "detection code" without an everyday explanation.
- Scenario labels used engineering terms rather than judge- and technician-friendly situations.
- The landing page did not include all problem, four-step workflow, differentiator, preview and final-CTA sections.
- The maintenance role flow needed clearer manager and technician actions.

## Pages changed

- Landing page: complete plain-language redesign with problem, workflow, differentiators, product preview and final CTA.
- Building Overview: renamed and simplified status, connection and reading language.
- Pump Details: renamed chart and equipment sections; normal ranges and sensor status are easier to scan.
- What's Happening?: reframed findings around what happened, why, seriousness and next action.
- Maintenance Tasks: role actions now use Review task, Schedule inspection, Complete repair and Check repair.
- Live Monitor & Demo: scenarios now use plain language and keep simulated-data labeling visible.

## Preserved

- Existing routes and five-screen structure.
- Shared scenario and work-order state.
- Deterministic detection and AI fallback behavior.
- Human control of maintenance and repair.
- Recharts, Next.js, Tailwind and the existing component design system.

## Remaining considerations

- Replace demo illustrations with an approved real HVAC photograph if one becomes available.
- Record actual 5G and sensor measurements before claiming real connectivity performance.
- Add real technician identity and authentication only if a deployment requires it.
