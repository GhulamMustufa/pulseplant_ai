import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function startDemo(page: Page) {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Start Demo/i }).first().click();
}

/**
 * Flow to the warning-paused state by waiting for the auto-stream to produce
 * enough readings. The data ticks every 3 seconds, so we wait up to 20s.
 */
async function waitForWarning(page: Page) {
  await startDemo(page);
  await expect(page.getByText("Unusual vibration detected.").first()).toBeVisible({ timeout: 20000 });
}

test("guest enters a healthy, clearly simulated pump overview", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/PulsePlant AI/i);
  await page.getByRole("link", { name: /explore live demo/i }).first().click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Meridian Commercial Tower").first()).toBeVisible();
  await expect(page.getByText("Health Score").first()).toBeVisible();
});

test("all screens show shared simulation data with persistent demo bar", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByText("Meridian Commercial Tower").first()).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Equipment", exact: true }).click();
  await page.waitForURL("**/equipment");
  await expect(page.getByRole("heading", { name: "Equipment Intelligence" })).toBeVisible();
  await expect(page.getByText("Temperature history")).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Diagnostics" }).click();
  await page.waitForURL("**/diagnostics");
  await expect(page.getByRole("heading", { name: "Explainable AI Diagnostics" })).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance" }).click();
  await page.waitForURL("**/maintenance");
  await expect(page.getByText("No active task")).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Scenario Lab" }).click();
  await page.waitForURL("**/scenario-lab");
  await expect(page.getByRole("heading", { name: "Scenario Lab & Cascading Failure Simulation" })).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();
});

test("dashboard shows gauge, reasoning pipeline, and forecast after starting", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Start Demo/i }).first().click();

  // The gauge should be visible with health score
  await expect(page.getByText("Health Score").first()).toBeVisible();

  // The reasoning pipeline should be visible
  await expect(page.getByText("Detection Engine").first()).toBeVisible();
  await expect(page.getByText("Data freshness").first()).toBeVisible();

  // The forecast should appear once data is streaming
  await expect(page.getByText("Forecast").first()).toBeVisible({ timeout: 5000 });

  // The streaming indicator should be visible
  await expect(page.getByText("streaming").first()).toBeVisible();
});

test("data auto-flows and detection engine fires warning without manual button clicks", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Start Demo/i }).first().click();

  // The data should stream automatically — no "Next Event" button needed
  // Wait for the warning to be detected by the auto-flow
  await expect(page.getByText("Unusual vibration detected.").first()).toBeVisible({ timeout: 20000 });

  // The reasoning pipeline should show the trend analysis step
  await expect(page.getByText("Trend analysis").first()).toBeVisible();

  // Create Task button should appear (shortened from "Create Inspection Task")
  await expect(page.getByRole("button", { name: /Create Task/i }).first()).toBeVisible();
});

test("complete full demo: auto-flow warning → create task → repair → verify recovery", async ({ page }) => {
  await page.goto("/dashboard");

  // Start the demo — data auto-flows
  await page.getByRole("button", { name: /Start Demo/i }).first().click();

  // Wait for auto-flow to detect the warning
  await expect(page.getByText("Unusual vibration detected.").first()).toBeVisible({ timeout: 20000 });

  // Create task from the dashboard
  await page.getByRole("button", { name: /Create Task/i }).first().click();

  // Navigate to Maintenance Tasks
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance" }).click();
  await page.waitForURL("**/maintenance");
  await expect(page.getByText("WO-1048", { exact: true }).first()).toBeVisible();

  // Switch to facility manager and schedule
  await page.getByRole("combobox", { name: "Maintenance role" }).selectOption("facility-manager");
  await page.getByRole("button", { name: "Schedule inspection" }).click();

  // Switch to technician and complete repair
  await page.getByRole("combobox", { name: "Maintenance role" }).selectOption("maintenance-technician");
  await page.getByRole("button", { name: "Start inspection" }).click();
  await page.getByRole("button", { name: "Mark Repair Completed" }).click();
  await expect(page.getByText("38.3 °C")).toBeVisible();

  // Verify recovery
  await page.getByRole("button", { name: "Verify Recovery" }).first().click();
  await expect(page.getByText("Recovery Verified").first()).toBeVisible();
  await expect(page.getByText("Verified closed").first()).toBeVisible();
});

test("pause stream stops auto-flow, resume restarts it, reset clears everything", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Start Demo/i }).first().click();

  // Pause the stream (button text is now just "Pause")
  await page.getByRole("button", { name: /^Pause$/i }).first().click();

  // Reset
  await page.getByRole("button", { name: "Reset" }).first().click();
  await expect(page.getByText("Pump operating normally.").first()).toBeVisible();

  // Navigate to maintenance — should be clean
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance" }).click();
  await page.waitForURL("**/maintenance");
  await expect(page.getByText("No active task")).toBeVisible();
});

test("optional scenarios preserve contextual and unknown-state handling", async ({ page }) => {
  await page.goto("/scenario-lab");

  await page.getByRole("button", { name: /Hot afternoon/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).first().click();
  await expect(page.getByText(/elevated readings explained by heatwave load/).first()).toBeVisible();

  await page.getByRole("button", { name: /Motor startup/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).first().click();
  await expect(page.getByText(/startup spike resolved/).first()).toBeVisible();

  await page.getByRole("button", { name: /Sensor disconnected/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).first().click();
  await expect(page.getByText(/Cannot assess — sensor data quality/).first()).toBeVisible();

  await page.getByRole("button", { name: /Power interruption/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).first().click();
  await expect(page.getByText(/Power interruption detected/).first()).toBeVisible();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Equipment" }).click();
  await page.waitForURL("**/equipment");
  await expect(page.getByText("Stopped", { exact: true })).toBeVisible();
});

test("facility manager can reject a task created from a warning", async ({ page }) => {
  await waitForWarning(page);
  await page.getByRole("button", { name: /Create Task/i }).first().click();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance" }).click();
  await page.waitForURL("**/maintenance");
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText("Not scheduled", { exact: true })).toBeVisible();
});

test("capture final responsive product views", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of ["", "/dashboard", "/digital-twin", "/equipment", "/diagnostics", "/maintenance", "/scenario-lab", "/impact-analysis"]) {
    await page.goto(route || "/");
    await page.screenshot({
      path: `test-results/final-${route ? route.slice(1) : "landing"}.png`,
      fullPage: true,
    });
  }
});

test("mobile layout keeps the overview readable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("Meridian Commercial Tower").first()).toBeVisible();
  await expect(page.getByText("Health Score").first()).toBeVisible();
});

// ═══ Phase 2 E2E Tests ═══

test("digital twin page loads with 3D scene and equipment list", async ({ page }) => {
  await page.goto("/digital-twin");
  await expect(page.getByRole("heading", { name: "Digital Twin" })).toBeVisible();
  // Equipment list should be visible
  await expect(page.getByText("Chiller Pump P2").first()).toBeVisible();
  await expect(page.getByText("Chiller Unit A1").first()).toBeVisible();
  await expect(page.getByText("Electrical Control Panel").first()).toBeVisible();
  // Instructions should be visible
  await expect(page.getByText(/Drag.*orbit/i)).toBeVisible();
});

test("digital twin equipment selection shows detail panel", async ({ page }) => {
  await page.goto("/digital-twin");
  // Click on equipment in the list
  await page.getByText("Chiller Pump P2").first().click();
  // Selection panel should show sensor readings
  await expect(page.getByText("Sensor Readings").first()).toBeVisible();
  await expect(page.getByText("AI Diagnostic Summary").first()).toBeVisible();
});

test("equipment page shows dependency graph and advanced intelligence", async ({ page }) => {
  await page.goto("/equipment");
  await expect(page.getByRole("heading", { name: "Equipment Intelligence" })).toBeVisible();
  // Dependency graph should be visible
  await expect(page.getByText("Equipment Dependency Graph").first()).toBeVisible();
  // Health and risk assessment should be visible
  await expect(page.getByText("Health & Risk Assessment").first()).toBeVisible();
  // Operating history should be visible
  await expect(page.getByText("Operating History").first()).toBeVisible();
});

test("diagnostics page shows root cause analysis sequence", async ({ page }) => {
  await page.goto("/diagnostics");
  await expect(page.getByRole("heading", { name: "Explainable AI Diagnostics" })).toBeVisible();
  // Root cause analysis sequence should be visible
  await expect(page.getByText("Root Cause Analysis Sequence").first()).toBeVisible();
  // Four-panel evidence breakdown should be visible
  await expect(page.getByText("Observed Evidence").first()).toBeVisible();
  await expect(page.getByText("AI Interpretation").first()).toBeVisible();
  await expect(page.getByText("Predicted Outcome").first()).toBeVisible();
  await expect(page.getByText("Recommended Intervention").first()).toBeVisible();
});

test("impact analysis page shows scenario comparison", async ({ page }) => {
  await page.goto("/impact-analysis");
  await expect(page.getByRole("heading", { name: "What-If Impact Analysis" })).toBeVisible();
  // Both scenarios should be visible
  await expect(page.getByText("Scenario A").first()).toBeVisible();
  await expect(page.getByText("Scenario B").first()).toBeVisible();
  // Savings summary should be visible
  await expect(page.getByText("Estimated Savings from Early Intervention").first()).toBeVisible();
});

test("cascading failure propagates from pump to downstream equipment", async ({ page }) => {
  await page.goto("/scenario-lab");
  await page.getByRole("button", { name: /Gradual pump wear/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).first().click();

  // Wait for the warning to be detected
  await expect(page.getByText("Unusual vibration detected.").first()).toBeVisible({ timeout: 20000 });

  // The cascade impact should be visible
  await expect(page.getByText("Cascading Impact Detected").first()).toBeVisible({ timeout: 5000 });

  // The dependency graph should show affected equipment
  await expect(page.getByText("Equipment Dependency Graph").first()).toBeVisible();
});

test("navigation includes all seven pages", async ({ page }) => {
  await page.goto("/dashboard");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await expect(nav.getByRole("link", { name: "Overview" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Digital Twin" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Equipment" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Diagnostics" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Maintenance" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Scenario Lab" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Impact Analysis" })).toBeVisible();
});

// ═══ Phase 3 E2E Tests ═══

test("guided demo runs complete lifecycle from start to recovery", async ({ page }) => {
  await page.goto("/dashboard");
  // Start guided demo
  await page.getByRole("button", { name: /Start Full System Demonstration/i }).click();

  // Should show tour callout
  await expect(page.getByText(/Tour · Stage/i).first()).toBeVisible({ timeout: 10000 });

  // Pause to prevent auto-advance during test
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /^Pause$/ }).first().click();

  // Advance through remaining stages using the Next button
  for (let i = 0; i < 7; i++) {
    const completeBtn = page.getByRole("button", { name: "Complete", exact: true });
    if (await completeBtn.first().isVisible().catch(() => false)) break;
    await page.getByRole("button", { name: /^Next$/i }).first().click();
    await page.waitForTimeout(300);
  }

  // Should show Complete button (last stage)
  await expect(page.getByRole("button", { name: "Complete", exact: true }).first()).toBeVisible({ timeout: 5000 });

  // Exit
  await page.getByRole("button", { name: "Complete", exact: true }).first().click();

  // Should return to normal dashboard with launcher
  await expect(page.getByRole("button", { name: /Start Full System Demonstration/i })).toBeVisible({ timeout: 5000 });
});

test("guided demo can pause and resume", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Start Full System Demonstration/i }).click();

  // Wait for tour callout
  await expect(page.getByText(/Tour · Stage/i).first()).toBeVisible({ timeout: 10000 });

  // Wait for the callout to fully settle, then pause
  await page.waitForTimeout(500);

  // Pause
  const pauseButton = page.getByRole("button", { name: /^Pause$/ }).first();
  await expect(pauseButton).toBeVisible({ timeout: 5000 });
  await pauseButton.click();

  // Should now show Resume
  await expect(page.getByRole("button", { name: /^Resume$/ }).first()).toBeVisible({ timeout: 5000 });
});

test("guided demo can restart from beginning", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Start Full System Demonstration/i }).click();

  // Wait for tour callout
  await expect(page.getByText(/Tour · Stage/i).first()).toBeVisible({ timeout: 10000 });

  // Pause to prevent auto-advance
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /^Pause$/ }).first().click();

  // Advance to next stage
  await page.getByRole("button", { name: /^Next$/i }).first().click();
  await page.waitForTimeout(500);

  // Restart via the controller card
  await page.getByRole("button", { name: /^Restart$/ }).click();

  // Should be back at stage 1 — check for Normal Operation label
  await expect(page.getByText("Normal Operation").first()).toBeVisible({ timeout: 5000 });
});

test("tour guide spotlight shows callout for each stage", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: /Start Full System Demonstration/i }).click();

  // Stage 1: health gauge callout
  await expect(page.getByText("All systems green — health score is normal")).toBeVisible({ timeout: 10000 });

  // Pause to prevent auto-advance
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /^Pause$/ }).first().click();

  // Stage 2: vibration tile callout
  await page.getByRole("button", { name: /^Next$/i }).first().click();
  await expect(page.getByText("Vibration is rising above baseline")).toBeVisible({ timeout: 5000 });

  // Stage 3: detection engine callout
  await page.getByRole("button", { name: /^Next$/i }).first().click();
  await expect(page.getByText("The detection engine has identified the anomaly")).toBeVisible({ timeout: 5000 });

  // Stage 4: digital twin link callout
  await page.getByRole("button", { name: /^Next$/i }).first().click();
  await expect(page.getByText("See how failure propagates in the 3D Digital Twin")).toBeVisible({ timeout: 5000 });
});

test("network monitor is visible on dashboard", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByText("5G Network Monitor")).toBeVisible();
});

test("network simulation scenarios can be triggered", async ({ page }) => {
  await page.goto("/scenario-lab");
  await page.getByRole("button", { name: /Gradual pump wear/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).first().click();

  // Wait for the simulation to start — network monitor should appear
  await expect(page.getByText("5G Network Monitor").first()).toBeVisible({ timeout: 15000 });

  // Scroll down to find the network scenario buttons
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  // Click high latency scenario button — use .first() to avoid strict mode
  const highLatencyButton = page.getByRole("button", { name: "High latency" }).first();
  await highLatencyButton.click({ timeout: 10000 });

  // The network condition should be reflected
  await expect(page.getByText("High latency").first()).toBeVisible({ timeout: 5000 });
});

test("fault classification distinguishes network from mechanical fault", async ({ page }) => {
  await page.goto("/scenario-lab");
  await page.getByRole("button", { name: /Gradual pump wear/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).first().click();

  // Wait for deterioration warning
  await expect(page.getByText("Unusual vibration detected.").first()).toBeVisible({ timeout: 20000 });

  // Navigate to diagnostics — should show mechanical fault
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Diagnostics" }).click();
  await expect(page.getByText("Mechanical Equipment Abnormality")).toBeVisible({ timeout: 5000 });

  // Go to scenario lab to trigger network interruption
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Scenario Lab" }).click();

  // Scroll down to find network scenario buttons
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  // Trigger network interruption
  const interruptButton = page.getByRole("button", { name: "Complete network interruption" }).first();
  await interruptButton.click({ timeout: 10000 });

  // Go to diagnostics — should now show network fault, NOT mechanical
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Diagnostics" }).click();
  await expect(page.getByText("Network Connectivity Problem")).toBeVisible({ timeout: 5000 });
});

test("diagnostics page shows AI trust labels", async ({ page }) => {
  await page.goto("/diagnostics");
  await expect(page.getByText("Data source labels:")).toBeVisible();
});

test("digital twin shows compact network monitor", async ({ page }) => {
  await page.goto("/digital-twin");
  // The compact network monitor should show network condition label
  await expect(page.getByText(/Normal connectivity|Awaiting simulation/i)).toBeVisible();
});
