import { expect, type Page } from "@playwright/test";
import sharp from "sharp";

/**
 * While a page streams in, React briefly keeps a hidden copy of its content in the DOM.
 * getByRole skips hidden nodes but getByText and getByLabel don't, so match visible text only.
 */
export const visibleText = (page: Page, text: string | RegExp) => page.getByText(text).filter({ visible: true });

export async function signUp(page: Page) {
  await page.goto("/signup");
  await page.getByRole("textbox", { name: "Name" }).fill("Test Creator");
  await page.getByRole("textbox", { name: "Email" }).fill(`e2e-${crypto.randomUUID()}@example.test`);
  await page.getByLabel("Password").fill("password-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
}

export async function createCharacter(page: Page, name: string): Promise<string> {
  await page.goto("/characters/new");
  await page.getByRole("textbox", { name: "Full name" }).fill(name);
  await page.getByRole("button", { name: "Create character" }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await page.waitForURL(/\/characters\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname;
}

export const png = async (name: string, color: string, width = 300, height = 400) => ({
  name, mimeType: "image/png",
  buffer: await sharp({ create: { width, height, channels: 3, background: color } }).png().toBuffer(),
});

export async function upload(page: Page, files: Awaited<ReturnType<typeof png>>[]) {
  await page.getByRole("button", { name: "Upload images" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Upload images" });
  await dialog.getByLabel("Choose image files").setInputFiles(files);
  await dialog.getByRole("button", { name: /^Upload \d/ }).click();
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();
}
