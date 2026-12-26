import { expect, test } from "@playwright/test";
import { createCharacter, png, signUp, upload, visibleText } from "./helpers";

test("character sheets: fill slots, version, switch the active one", async ({ page }) => {
  await signUp(page);
  const path = await createCharacter(page, "Sheet Test");
  await page.goto(`${path}/gallery`);
  await upload(page, [await png("front.png", "#a53")]);
  await page.goto(`${path}/sheet`);
  await page.getByRole("button", { name: "Create character sheet" }).click();
  await page.getByRole("button", { name: "Create version" }).click();
  await page.getByRole("button", { name: "Add Front view" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "front.png" }).click();
  await expect(page.getByRole("button", { name: "View Front view" })).toBeVisible();

  // Upload straight into the single-image slot
  await page.getByRole("button", { name: "Add Complete sheet" }).click();
  await page.getByLabel("Upload a new image").setInputFiles(await png("sheet.png", "#35a", 800, 450));
  await expect(page.getByRole("button", { name: "View Complete sheet" })).toBeVisible();

  await page.getByRole("button", { name: "New version" }).click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Name" }).fill("Winter look");
  await page.getByRole("button", { name: "Create version" }).click();
  await expect(page.getByRole("button", { name: "Add Front view" })).toBeVisible();
  await page.getByRole("button", { name: "Make active" }).click();
  await expect(visibleText(page, "Active version")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Sheet version" })).toContainText("Winter look (active)");
});

test("wardrobe items combine into an outfit the composer can use", async ({ page }) => {
  await signUp(page);
  const path = await createCharacter(page, "Dressed");
  await page.goto("/wardrobe");
  for (const [name, prompt] of [["Coat", "waxed olive coat"], ["Shirt", "cream linen shirt"]]) {
    await page.getByRole("button", { name: "New item" }).click();
    await page.getByRole("textbox", { name: "Name", exact: true }).fill(name);
    await page.getByRole("textbox", { name: "Outfit prompt" }).fill(prompt);
    await page.getByRole("button", { name: "Save item" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await page.getByRole("button", { name: "New outfit" }).click();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("On duty");
  await page.getByRole("button", { name: "Shirt", exact: true }).click();
  await page.getByRole("button", { name: "Coat", exact: true }).click();
  await page.getByRole("button", { name: "Save outfit" }).click();
  await expect(page.getByRole("heading", { name: "On duty" })).toBeVisible();

  await page.goto(`/prompts/composer?character=${path.split("/").pop()}`);
  await page.getByRole("combobox", { name: "Outfit preset" }).click();
  await page.getByRole("option", { name: "On duty" }).click();
  const output = page.getByRole("region", { name: "Final prompt" }).getByTestId("resolved-prompt");
  await expect(output).toContainText("cream linen shirt, waxed olive coat");

  const labels = () => page.getByRole("list", { name: "Prompt components" }).getByRole("switch").evaluateAll((all) => all.map((s) => s.getAttribute("aria-label")));
  const handle = (await page.getByRole("button", { name: "Drag Character identity" }).boundingBox())!;
  const target = (await page.getByRole("button", { name: "Drag Outfit" }).boundingBox())!;
  await page.mouse.move(handle.x + 8, handle.y + 8);
  await page.mouse.down();
  await page.mouse.move(target.x + 8, target.y + 30, { steps: 15 });
  await page.mouse.up();
  await expect.poll(async () => (await labels()).indexOf("Include Character identity")).toBeGreaterThan(0);
  expect(new Set(await labels()).size).toBe(10);
});

test("password reset by email", async ({ page, request }) => {
  const mail = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
  test.skip(!(await request.get(`${mail}/api/v1/messages`).then((r) => r.ok(), () => false)), "Needs the local mail catcher");
  const email = `reset-${crypto.randomUUID()}@example.test`;
  await page.goto("/signup");
  await page.getByRole("textbox", { name: "Name" }).fill("Reset");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByLabel("Password").fill("password-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(visibleText(page, "Check your inbox")).toBeVisible();

  const search = await (await request.get(`${mail}/api/v1/search`, { params: { query: `to:${email}` } })).json();
  const message = await (await request.get(`${mail}/api/v1/message/${search.messages[0].ID}`)).json();
  await page.goto(message.Text.match(/https?:\/\/\S*verify\S*/)[0].replace(/[)\]]+$/, ""));
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
  await page.getByLabel("New password").fill("password-456");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(visibleText(page, "Password changed")).toBeVisible();
  await page.goto("/");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByLabel("Password").fill("password-456");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
});
