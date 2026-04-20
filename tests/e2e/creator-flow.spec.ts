import { expect, test } from "@playwright/test";

test("creator flow smoke path", async ({ page }) => {
  await page.route("**/api/health", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ status: "ok", version: "0.1.0" }),
    });
  });

  await page.route("**/api/pricing/quote", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        response_price: "1.89",
        platform_fee: "0.21",
        total_creator_cost: "2.10",
        currency: "USDC",
        factors: { urgency: 1.2, quality: 1.1 },
      }),
    });
  });

  await page.route("**/api/surveys/validate", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "srv_validation_01", status: "validated" }),
    });
  });

  await page.route(/.*\/api\/surveys$/, async (route) => {
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ id: "srv_demo_01", status: "open", title: "Urban commute preferences" }),
    });
  });

  await page.route("**/api/surveys/srv_demo_01", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "srv_demo_01",
        status: "open",
        title: "Urban commute preferences",
        description: "Understand how employed commuters choose transport modes.",
        creator_profile_id: "prf_creator_01",
        domain: "transport",
        total_budget: "75.00",
        questions: [{ id: "qst_01" }],
      }),
    });
  });

  await page.route("**/api/reports/surveys/srv_demo_01", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        survey_id: "srv_demo_01",
        status: "collecting",
        target_response_count: 50,
        collected_response_count: 12,
        completion_rate: "24%",
        spend_to_date: "18.00",
        average_quality_score: "0.84",
      }),
    });
  });

  await page.goto("/");
  await page.getByRole("link", { name: /launch creator console/i }).click();
  await page.getByRole("button", { name: /check core health/i }).click();
  await expect(page.getByText(/status: ok/i)).toBeVisible();

  await page.getByRole("button", { name: /request pricing quote/i }).click();
  await expect(
    page.locator(".metric-card").filter({ hasText: "Total creator cost" }).locator("strong"),
  ).toHaveText("2.10");

  await page.getByRole("button", { name: /run validation/i }).click();
  await expect(page.getByText(/draft accepted by the core/i)).toBeVisible();

  await page.getByRole("button", { name: /publish survey/i }).click();
  await expect(page).toHaveURL(/\/surveys\/srv_demo_01$/);
  await expect(page.getByText(/live dashboard for srv_demo_01/i)).toBeVisible();
  await expect(page.getByText(/collected responses/i)).toBeVisible();
});

test("creator flow shows validation failures", async ({ page }) => {
  await page.route("**/api/surveys/validate", async (route) => {
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({
        detail: [
          {
            loc: ["body", "total_budget"],
            msg: "must be >= price_per_response * target_response_count",
            type: "value_error",
          },
        ],
      }),
    });
  });

  await page.goto("/create");
  await page.getByRole("button", { name: /run validation/i }).click();

  await expect(page.locator(".issue-summary")).toContainText(
    /must be >= price_per_response \* target_response_count/i,
  );
});
