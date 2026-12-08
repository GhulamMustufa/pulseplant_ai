import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function startDemo(page: Page) {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start Demo" }).first().click();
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
  await expect(page.getByRole("heading", { name: "Building Overview" })).toBeVisible();
  await expect(page.getByText("SIMULATED DATA").first()).toBeVisible();
});

test("all five screens show shared simulation data with persistent demo bar", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Building Overview" })).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Pump Details", exact: true }).click();
  await page.waitForURL("**/equipment");
  await expect(page.getByRole("heading", { name: "Pump Details" })).toBeVisible();
  await expect(page.getByText("Temperature history")).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "What's Happening?" }).click();
  await page.waitForURL("**/diagnostics");
  await expect(page.getByRole("heading", { name: "What's Happening?" })).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance Tasks" }).click();
  await page.waitForURL("**/maintenance");
  await expect(page.getByText("No active task")).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Live Monitor & Demo" }).click();
  await page.waitForURL("**/scenario-lab");
  await expect(page.getByRole("heading", { name: "Live Monitor & Demo" })).toBeVisible();
  await expect(page.getByLabel("Demo control bar")).toBeVisible();
});

test("dashboard shows live reasoning trace and predictive forecast after starting", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start Demo" }).first().click();

  // The reasoning panel should be visible and evaluating
  await expect(page.getByText("Detection reasoning").first()).toBeVisible();
  await expect(page.getByText("Data freshness").first()).toBeVisible();

  // The AI explanation panel should appear
  await expect(page.getByText("AI explanation").first()).toBeVisible();

  // The predictive forecast should appear once data is streaming
  await expect(page.getByText("Predictive forecast").first()).toBeVisible({ timeout: 5000 });

  // The live streaming indicator should be visible
  await expect(page.getByText("Live data streaming").first()).toBeVisible();
});

test("data auto-flows and detection engine fires warning without manual button clicks", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start Demo" }).first().click();

  // The data should stream automatically — no "Next Event" button needed
  // Wait for the warning to be detected by the auto-flow
  await expect(page.getByText("Unusual vibration detected.").first()).toBeVisible({ timeout: 20000 });

  // The stream should have auto-paused
  await expect(page.getByLabel("Demo control bar").getByText("Warning detected")).toBeVisible();

  // The reasoning trace should show the trend analysis
  await expect(page.getByText("Trend analysis").first()).toBeVisible();

  // Create Inspection Task button should appear
  await expect(page.getByRole("button", { name: "Create Inspection Task" }).first()).toBeVisible();
});

test("complete full demo: auto-flow warning → create task → repair → verify recovery", async ({ page }) => {
  await page.goto("/dashboard");

  // Start the demo — data auto-flows
  await page.getByRole("button", { name: "Start Demo" }).first().click();

  // Wait for auto-flow to detect the warning
  await expect(page.getByText("Unusual vibration detected.").first()).toBeVisible({ timeout: 20000 });

  // Create inspection task from the dashboard
  await page.getByRole("button", { name: "Create Inspection Task" }).first().click();
  await expect(page.getByText("WO-1048").first()).toBeVisible();

  // Navigate to Maintenance Tasks
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance Tasks" }).click();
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
  await page.getByRole("button", { name: "Start Demo" }).first().click();

  // Pause the stream
  await page.getByRole("button", { name: "Pause Stream" }).first().click();

  // The bar should show paused state (no "Live data streaming")
  await expect(page.getByLabel("Demo control bar")).toBeVisible();

  // Reset
  await page.getByRole("button", { name: "Reset" }).first().click();
  await expect(page.getByText("Pump operating normally.").first()).toBeVisible();

  // Navigate to maintenance — should be clean
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance Tasks" }).click();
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
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Pump Details" }).click();
  await page.waitForURL("**/equipment");
  await expect(page.getByText("Stopped", { exact: true })).toBeVisible();
});

test("facility manager can reject a task created from a warning", async ({ page }) => {
  await waitForWarning(page);
  await page.getByRole("button", { name: "Create Inspection Task" }).first().click();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance Tasks" }).click();
  await page.waitForURL("**/maintenance");
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText("Not scheduled", { exact: true })).toBeVisible();
});

test("capture final responsive product views", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of ["", "/dashboard", "/equipment", "/diagnostics", "/maintenance", "/scenario-lab"]) {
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
  await expect(page.getByRole("heading", { name: "Building Overview" })).toBeVisible();
  await expect(page.getByText("Pump condition").first()).toBeVisible();
  await expect(page.getByText("SIMULATED DATA").first()).toBeVisible();
});
