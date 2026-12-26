import { expect, test } from "@playwright/test";
import { createCharacter, png, signUp, upload, visibleText } from "./helpers";

test("upload, promote, lock, revise: versions never overwrite each other", async ({ page }) => {
  await signUp(page);
  const path = await createCharacter(page, "Mara Ellison");

  await page.goto(`${path}/gallery`);
  await upload(page, [await png("front.png", "#aa5533"), await png("side.png", "#3355aa", 400, 300)]);
  await expect(page.getByRole("button", { name: "Open front.png" })).toBeVisible();
  await expect(visibleText(page, "2 images")).toBeVisible();

  await page.goto(`${path}/identity`);
  const unreviewed = page.getByRole("region", { name: "Unreviewed" });
  const canonical = page.getByRole("region", { name: "Canonical references" });
  await expect(unreviewed.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Lock identity" })).toBeDisabled();

  // Promotion is explicit and confirmed
  await unreviewed.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Open front.png" }) }).getByRole("button", { name: /Review status/ }).click();
  await page.getByRole("menuitem", { name: "Promote to canonical" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Promote" }).click();
  await expect(canonical.getByRole("button", { name: "Open front.png" })).toBeVisible();

  await page.getByRole("textbox", { name: "Prompt", exact: true }).fill("Mara, a signal engineer");
  await page.getByRole("button", { name: "Save prompt" }).click();
  await page.getByRole("button", { name: "Lock identity" }).click();
  await page.getByRole("textbox", { name: "Revision notes" }).fill("First look");
  await page.getByRole("button", { name: "Lock with 1 reference" }).click();
  await expect(visibleText(page, "Locked to version 1")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Prompt", exact: true })).toBeDisabled();

  await page.goto(`${path}/appearance`);
  await expect(page.getByRole("textbox", { name: "Eye color" })).toBeDisabled();

  // The snapshot protects its images
  await page.goto(`${path}/gallery`);
  await page.getByRole("button", { name: "Open front.png" }).click();
  await page.getByRole("button", { name: "Delete image" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(visibleText(page, "part of an identity version")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();

  await page.goto(`${path}/identity`);
  await page.getByRole("button", { name: "Start new revision" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Start revision" }).click();
  await expect(visibleText(page, "Revision in progress")).toBeVisible();
  await page.getByRole("textbox", { name: "Prompt", exact: true }).fill("Mara, older now");
  await page.getByRole("button", { name: "Save prompt" }).click();
  await expect(visibleText(page, "Base prompt saved")).toBeVisible();
  await page.getByRole("button", { name: "Lock identity" }).click();
  await page.getByRole("button", { name: "Lock with 1 reference" }).click();
  await expect(visibleText(page, "Locked to version 2")).toBeVisible();
  await page.getByText("First look").first().click();
  await expect(visibleText(page, "Mara, a signal engineer")).toBeVisible();
});
