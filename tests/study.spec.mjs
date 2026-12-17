import { test, expect } from "@playwright/test";
test("private study flow with fixture sessions", async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 790 });
  await page.goto("/");
  await page.getByText("Sign in").click();
  const click = (label) =>
    page.getByRole("button", { name: label, exact: true }).click();
  await click("alice");
  const notes = page.getByLabel("Study notes");
  await notes.fill("a".repeat(8010));
  expect((await notes.inputValue()).length).toBe(8000);
  await notes.fill("invalid");
  await click("Preview cards");
  await expect(page.locator("main [role=alert]")).toBeVisible();
  await notes.fill("Earth: A rocky planet");
  await click("Preview cards");
  await expect(page.getByText("Earth", { exact: true })).toBeVisible();
  await page.route("**/api/generate", (r) => r.abort(), { times: 1 });
  await click("Generate 8 with OpenAI");
  await expect(page.getByText(/Connection interrupted/)).toBeVisible();
  await expect(notes).toHaveValue("Earth: A rocky planet");
  await click("Generate 8 with OpenAI");
  await expect(page.getByText("Question 0")).toBeVisible();
  await page.getByLabel("Collection name").fill("Orbit");
  await click("Save collection");
  await page.getByText(/Study now/).click();
  await page.waitForURL("**/flashcard?id=*");
  await expect(page.getByRole("heading", { name: "Orbit" })).toBeVisible();
  await page.getByText("Question 0").click();
  await expect(page.getByText("Answer 0")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Question 0")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Question 0")).toBeVisible();
  const study = page.url();
  await page.getByText("Library").click();
  await expect(page.getByText("Orbit")).toBeVisible();
  await page.getByText("Create", { exact: true }).click();
  await notes.fill("Moon: Satellite");
  await click("Preview cards");
  await page.getByLabel("Collection name").fill("orbit");
  await click("Save collection");
  await expect(page.getByText(/already have/)).toBeVisible();
  await click("Sign out");
  await click("bob");
  await page.waitForURL("**/generate");
  await page.goto(study);
  await expect(page.getByText(/Collection not found/)).toBeVisible();
  expect((await request.get("/api/decks")).status()).toBe(401);
  expect((await request.post("/api/checkout_session")).status()).toBe(404);
});
test("device AI previews cards without a cloud generation request", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "LanguageModel", {
      value: {
        availability: async () => "available",
        create: async () => ({
          destroy() {},
          prompt: async () =>
            JSON.stringify([{ front: "A planet?", back: "Earth" }]),
        }),
      },
    }),
  );
  const calls = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/generate")) calls.push(r.url());
  });
  await page.goto("/login");
  await page.getByText("alice").click();
  await page.getByLabel("Study notes").fill("Earth is a planet.");
  await page.getByRole("button", { name: "Generate with device AI" }).click();
  await expect(page.getByText("A planet?")).toBeVisible();
  expect(calls).toEqual([]);
});
