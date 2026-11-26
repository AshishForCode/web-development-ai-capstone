const { test, expect } = require("@playwright/test");

const urls = (process.env.SMOKE_URLS ||
  "http://127.0.0.1:3000/,http://127.0.0.1:3001/,http://127.0.0.1:3011/,http://127.0.0.1:3012/")
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);

for (const url of urls) {
  test(`loads ${url} with one visible primary heading and no console errors`, async ({ page }) => {
    const errors = [];
    const failedResponses = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (response.status() >= 400) {
        failedResponses.push(`${response.status()} ${response.url()}`);
      }
    });

    const response = await page.goto(url, { waitUntil: "networkidle" });
    expect(response && response.ok(), `Expected ${url} to return a successful response`).toBeTruthy();
    await expect(page.locator("h1:visible")).toHaveCount(1);
    expect(errors, `Browser console errors on ${url}; failed responses: ${failedResponses.join(", ")}`).toEqual([]);
  });
}
