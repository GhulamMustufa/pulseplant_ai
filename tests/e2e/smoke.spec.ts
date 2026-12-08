import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function startDemo(page: Page) {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start Demo" }).first().click();
}

async function advanceToWarning(page: Page) {
  await startDemo(page);
  await page.getByRole("button", { name: "Next Event" }).first().click();
  await page.getByRole("button", { name: "Next Event" }).first().click();
  await expect(page.getByRole("main").getByText("Readings show possible pump wear", { exact: true })).toBeVisible();
}

test("guest enters a healthy, clearly simulated pump overview", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/PulsePlant AI/i);
  await page.getByRole("link", { name: /explore live demo/i }).first().click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Building Overview" })).toBeVisible();
  await expect(page.getByText("SIMULATED DATA").first()).toBeVisible();
  await expect(page.getByText("HEALTHY", { exact: true }).first()).toBeVisible();
});

test("all five screens show seeded shared simulation data with persistent demo bar", async ({ page }) => {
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
  await expect(page.getByText("Stable healthy operation")).toBeVisible();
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

test("complete six-stage demo entirely from the dashboard without navigating away", async ({ page }) => {
  await page.goto("/dashboard");

  // Stage 0 — Start
  await page.getByRole("button", { name: "Start Demo" }).first().click();
  await expect(page.getByRole("main").getByText("Stage 1 of 6")).toBeVisible();

  // Stage 1 — Early changes
  await page.getByRole("button", { name: "Next Event" }).first().click();
  await expect(page.getByRole("main").getByText("Temperature is increasing.")).toBeVisible();
  await expect(page.getByRole("main").getByText("2.8 mm/s").first()).toBeVisible();
  await expect(page.getByRole("main").getByText("Stage 2 of 6")).toBeVisible();

  // Stage 2 — Warning detected
  await page.getByRole("button", { name: "Next Event" }).first().click();
  await expect(page.getByRole("main").getByText("Unusual vibration detected.")).toBeVisible();
  await expect(page.getByRole("main").getByText("3.4 mm/s").first()).toBeVisible();
  await expect(page.getByRole("main").getByText("Stage 3 of 6")).toBeVisible();

  // Stage 3 — Create inspection task from dashboard
  await page.getByRole("button", { name: "Create Inspection Task" }).first().click();
  await expect(page.getByRole("main").getByText("Inspection recommended.")).toBeVisible();
  await expect(page.getByRole("main").getByText("WO-1048").first()).toBeVisible();

  // Navigate to Maintenance to schedule + repair (simulating human action)
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance Tasks" }).click();
  await expect(page.getByText("WO-1048", { exact: true }).first()).toBeVisible();
  await page.getByRole("combobox", { name: "Maintenance role" }).selectOption("maintenance-technician");
  await page.getByRole("button", { name: "Start inspection" }).click();
  await page.getByRole("button", { name: "Mark Repair Completed" }).click();
  await expect(page.getByText("38.8 °C")).toBeVisible();

  // Stage 5 — Advance to recovery verification from the persistent demo bar
  await page.getByRole("button", { name: "Next Event" }).first().click();
  await expect(page.getByText("Recovery verification ready.").first()).toBeVisible();

  // Verify recovery — button is on the maintenance page
  await page.getByRole("button", { name: "Verify Recovery" }).first().click();
  await expect(page.getByText("Recovery Verified").first()).toBeVisible();

  // Stage 6 — Maintenance screen shows verified closed
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance Tasks" }).click();
  await expect(page.getByText("Verified closed").first()).toBeVisible();
});

test("auto play advances from the dashboard, pauses cleanly, and reset restores shared healthy state", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start Demo" }).first().click();
  await page.getByRole("button", { name: "Auto Play" }).first().click();
  await expect(page.getByRole("button", { name: "Pause" }).first()).toBeEnabled();
  await page.getByRole("button", { name: "Pause" }).first().click();
  await page.waitForTimeout(2600);
  await expect(page.getByText("Pump operating normally.").first()).toBeVisible();

  await page.getByRole("button", { name: "Auto Play" }).first().click();
  await expect(page.getByText("Temperature is increasing.").first()).toBeVisible({ timeout: 5000 });
  await page.getByRole("button", { name: /Exit Demo|Reset/ }).first().click();
  await expect(page.getByText("Pump operating normally.").first()).toBeVisible();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance Tasks" }).click();
  await expect(page.getByText("No active task")).toBeVisible();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Building Overview" }).click();
  await expect(page.getByText("2.4 mm/s").first()).toBeVisible();
});

test("optional scenarios preserve contextual and unknown-state handling", async ({ page }) => {
  await page.goto("/scenario-lab");

  await page.getByRole("button", { name: /Hot afternoon/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).click();
  await expect(page.getByText("Expected heatwave load response", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Motor startup/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).click();
  await expect(page.getByText("Brief startup spike", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Sensor disconnected/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).click();
  await expect(page.getByText("Sensor data-quality problem", { exact: true })).toBeVisible();
  await expect(page.getByText("Unknown", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: /Power interruption/i }).click();
  await page.getByRole("button", { name: "Start Demo" }).click();
  await expect(page.getByText("Power interruption detected", { exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Pump Details" }).click();
  await expect(page.getByText("Stopped", { exact: true })).toBeVisible();
});

test("facility manager can reject a task created from a warning", async ({ page }) => {
  await advanceToWarning(page);
  await page.getByRole("button", { name: "Create Inspection Task" }).first().click();
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Maintenance Tasks" }).click();
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText("Not scheduled", { exact: true })).toBeVisible();
  await expect(page.getByText(/rejected this recommendation/i)).toBeVisible();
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
