import { test, expect } from "@playwright/test";

test("guest enters the PulsePlant building overview", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/PulsePlant AI/i);
  await page.getByRole("link", { name: /explore live demo/i }).first().click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Building Overview" })).toBeVisible();
  await expect(page.getByText("CHW-P-02").first()).toBeVisible();
});

test("all five application screens are reachable", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Building Overview" })).toBeVisible();

  await page.goto("/equipment");
  await expect(page.getByRole("heading", { name: "Pump Details" })).toBeVisible();
  await expect(page.getByText("Temperature history")).toBeVisible();

  await page.goto("/diagnostics");
  await expect(page.getByRole("heading", { name: "What's Happening?" })).toBeVisible();
  await expect(page.getByText("Readings show possible pump wear")).toBeVisible();

  await page.goto("/maintenance");
  await expect(page.getByRole("heading", { name: "Maintenance Tasks" })).toBeVisible();

  await page.goto("/scenario-lab");
  await expect(page.getByRole("heading", { name: "Live Monitor & Demo" })).toBeVisible();
});

test("scenario lab triggers deterioration and maintenance workflow", async ({ page }) => {
  await page.goto("/scenario-lab");
  await page.getByRole("button", { name: /gradual pump wear/i }).click();
  await expect(page.getByText("Readings show possible pump wear")).toBeVisible();
  await expect(page.getByRole("link", { name: /open maintenance/i })).toBeVisible();
});

test("maintenance recovery can close only after verification", async ({ page }) => {
  await page.goto("/maintenance");
  await page.getByRole("combobox", { name: /maintenance role/i }).selectOption("maintenance-technician");
  await expect(page.getByText("WO-1048", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /review task/i }).click();
  await page.getByRole("button", { name: /complete repair/i }).click();
  await expect(page.getByRole("button", { name: /check repair/i })).toBeVisible();

  await page.getByRole("button", { name: /check repair/i }).click();
  await expect(page.getByText("Recovery criteria met")).toBeVisible();
  await expect(page.getByText("Verified closed")).toBeVisible();
});

test("edge scenarios remain unknown and require human handling", async ({ page }) => {
  await page.goto("/scenario-lab");

  await page.getByRole("button", { name: /unusual sensor values/i }).click();
  await expect(page.getByText("Invalid sensor values rejected")).toBeVisible();

  await page.getByRole("button", { name: /internet connection lost/i }).click();
  await expect(page.getByText("Telemetry connection disconnected")).toBeVisible();
  await expect(page.getByText("disconnected (simulated)")).toBeVisible();

  await page.getByRole("button", { name: /not enough reading history/i }).click();
  await expect(page.getByText("Insufficient history for prediction")).toBeVisible();
});

test("facility manager can reject a maintenance recommendation", async ({ page }) => {
  await page.goto("/maintenance");
  await page.getByRole("combobox", { name: /maintenance role/i }).selectOption("facility-manager");
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByText(/No work order remains active/i)).toBeVisible();
});

test("facility manager sees inspection scheduling reflected in work-order status", async ({ page }) => {
  await page.goto("/maintenance");
  await page.getByRole("combobox", { name: /maintenance role/i }).selectOption("facility-manager");
  await page.getByRole("button", { name: /schedule inspection/i }).click();
  await expect(page.getByText("Scheduled", { exact: true })).toBeVisible();
  await expect(page.getByText(/Inspection scheduled for tonight/i)).toBeVisible();
});

test("power interruption state is shared by the demo and Pump Details", async ({ page }) => {
  await page.goto("/scenario-lab");
  await page.getByRole("button", { name: /power interruption/i }).click();
  await expect(page.getByText(/Each packet repeats the selected scenario's fixed sample values/i)).toBeVisible();
  await page.getByRole("link", { name: /Pump Details/i }).click();
  await expect(page.getByText("Stopped", { exact: true })).toBeVisible();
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
  await page.screenshot({
    path: "test-results/final-mobile-dashboard.png",
    fullPage: true,
  });
});
