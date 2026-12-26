import { expect, test } from "@playwright/test";
import { createCharacter, png, signUp, upload, visibleText } from "./helpers";

test("generate from canonical references: results are saved unreviewed, and the limit holds", async ({ page }) => {
  await signUp(page);
  const path = await createCharacter(page, "Mara");
  await page.goto(`${path}/gallery`);
  await upload(page, [await png("front.png", "#a53")]);
  await page.getByRole("button", { name: "Open front.png" }).click();
  await page.getByRole("button", { name: /Review status/ }).click();
  await page.getByRole("menuitem", { name: "Promote to canonical" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Promote" }).click();
  await expect(page.getByRole("button", { name: "Review status: Canonical" })).toBeVisible();

  // The composed prompt carries over
  await page.goto(`/prompts/composer?character=${path.split("/").pop()}`);
  for (const name of ["Character identity", "Appearance", "Outfit", "Environment"]) await page.getByRole("switch", { name: `Include ${name}` }).click();
  await page.getByRole("textbox", { name: "Pose", exact: true }).fill("NEEDS REFERENCE {{character.name}} leaning");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Generation Studio" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Prompt", exact: true })).toHaveValue("NEEDS REFERENCE Mara leaning");
  await expect(page.getByRole("group", { name: "References" }).getByRole("button", { name: /^Remove/ })).toHaveCount(1);
  await expect(page.getByTestId("allowance")).toContainText("6 of 6");

  const results = page.getByRole("region", { name: "Results" });
  const pictures = results.getByRole("button", { name: /^Open generated-/ });
  await page.getByRole("button", { name: "Generate 1 image" }).click();
  await expect(results.getByRole("status")).toBeVisible();
  // Leaving does not cancel the work
  await page.goto("/");
  await page.goto(`/studio?character=${path.split("/").pop()}`);
  await expect(pictures).toHaveCount(1);
  await expect(results.getByText("Unreviewed")).toBeVisible();

  await page.getByRole("textbox", { name: "Prompt", exact: true }).fill("On a pier");
  await page.getByRole("combobox", { name: "Provider" }).click();
  await page.getByRole("option", { name: "OpenAI" }).click();
  await page.getByRole("combobox", { name: "Images" }).click();
  await page.getByRole("option", { name: "3 images" }).click();
  await page.getByRole("button", { name: "Generate 3 images" }).click();
  await expect(pictures).toHaveCount(4);
  await expect(page.getByTestId("allowance")).toContainText("2 of 6");

  await page.getByRole("button", { name: "Generate 3 images" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "over your limit" })).toContainText("You have 2 left");

  await page.goto(`${path}/gallery`);
  await expect(visibleText(page, "5 images")).toBeVisible();
  await page.getByRole("button", { name: /^Open generated-/ }).first().click();
  await expect(visibleText(page, "mock-openai")).toBeVisible();
  await expect(page.getByRole("button", { name: "Review status: Unreviewed" })).toBeVisible();
});

test("a blocked prompt is explained and leaves no image behind", async ({ page }) => {
  await signUp(page);
  const path = await createCharacter(page, "Ada");
  await page.goto(`/studio?character=${path.split("/").pop()}`);
  await page.getByRole("button", { name: "Generate 1 image" }).click();
  await expect(visibleText(page, "Write a prompt.")).toBeVisible();
  await page.getByRole("textbox", { name: "Prompt", exact: true }).fill("BLOCK ME");
  await page.getByRole("button", { name: "Generate 1 image" }).click();
  await expect(visibleText(page, "Google Gemini's safety filter blocked this.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Open generated-/ })).toHaveCount(0);
});
