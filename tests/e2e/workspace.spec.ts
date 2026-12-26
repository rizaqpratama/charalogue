import { expect, test } from "@playwright/test";
import { createCharacter, png, signUp, upload, visibleText } from "./helpers";

test("signed-out visitors are sent to sign in, and wrong passwords are refused", async ({ page, request }) => {
  await page.goto("/characters?q=a");
  await expect(page).toHaveURL(/\/login\?next=%2Fcharacters%3Fq%3Da/);
  await page.getByRole("textbox", { name: "Email" }).fill("nobody@example.test");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(visibleText(page, "That email and password don't match.")).toBeVisible();
  expect((await request.get("/api/images")).status()).toBe(401);
});

test("catalogue: create, search, favorite, duplicate, archive, delete", async ({ page }) => {
  await signUp(page);
  const path = await createCharacter(page, "Tobias Okafor");
  await page.getByRole("link", { name: "Edit profile" }).click();
  await page.getByRole("combobox", { name: "Tags" }).fill("Keeper,");
  await page.getByRole("textbox", { name: "Height (cm)" }).fill("tall");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(visibleText(page, "Enter a number up to 1000.")).toBeVisible();
  await page.getByRole("textbox", { name: "Height (cm)" }).fill("184");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(visibleText(page, "184 cm")).toBeVisible();

  await createCharacter(page, "Isolde Wren");
  await page.goto("/characters");
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByPlaceholder("Search name, description, tags").fill("keeper");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page).toHaveURL(/q=keeper/);

  await page.getByRole("button", { name: "Add Tobias Okafor to favorites" }).click();
  await expect(page.getByRole("button", { name: "Remove Tobias Okafor from favorites" })).toBeVisible();

  await page.getByRole("button", { name: "Actions for Tobias Okafor" }).click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(page.getByRole("heading", { name: "Tobias Okafor (copy)" })).toBeVisible();

  await page.getByRole("button", { name: "Actions for Tobias Okafor (copy)" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(visibleText(page, "Tobias Okafor (copy) archived")).toBeVisible();
  await page.goto("/characters");
  await expect(page.getByRole("article")).toHaveCount(2);

  await page.goto(path);
  await page.getByRole("button", { name: "Actions for Tobias Okafor" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete character" }).click();
  await expect(page).toHaveURL(/\/characters$/);
  await expect(page.getByRole("article")).toHaveCount(1);
});

test("gallery: reject fakes, edit details, tag, compare, collect, download, delete", async ({ page }) => {
  await signUp(page);
  await page.goto("/collections");
  await page.getByRole("button", { name: "New collection" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Mood");
  await page.getByRole("button", { name: "Create collection" }).click();
  await expect(page.getByRole("heading", { name: "Mood" })).toBeVisible();

  await page.goto("/library");
  await page.getByRole("button", { name: "Upload images" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Choose image files").setInputFiles({ name: "fake.png", mimeType: "image/png", buffer: Buffer.from("<script>") });
  await dialog.getByRole("button", { name: "Upload 1 image" }).click();
  await expect(dialog.getByText("couldn't be read as an image")).toBeVisible();
  await page.keyboard.press("Escape");

  await upload(page, [await png("one.png", "#777"), await png("two.png", "#a84")]);
  await page.getByRole("button", { name: "Open one.png" }).click();
  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill("Harbor study");
  await page.getByRole("textbox", { name: "Seed" }).fill("421");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByRole("heading", { name: "Harbor study" })).toBeVisible();
  await expect(visibleText(page, "421")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download original" }).click();
  expect((await download).suggestedFilename()).toBe("one.png");
  await page.keyboard.press("Escape");

  const selectBoth = async () => {
    await page.getByRole("checkbox", { name: "Select Harbor study" }).click();
    await page.getByRole("checkbox", { name: "Select two.png" }).click();
  };
  await selectBoth();
  const bar = page.getByRole("toolbar", { name: "Selected images" });
  await bar.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByRole("dialog", { name: "Compare images" }).getByRole("figure")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await bar.getByRole("button", { name: "Tag" }).click();
  await page.getByRole("combobox", { name: "Tags to add" }).fill("draft,");
  await page.getByRole("button", { name: "Add tags" }).click();
  await expect(visibleText(page, "Tagged 2 images")).toBeVisible();
  await selectBoth();
  await bar.getByRole("button", { name: "Collect" }).click();
  await page.getByRole("menuitem", { name: "Mood" }).click();
  await expect(visibleText(page, "Added to Mood")).toBeVisible();

  await page.goto("/collections");
  await expect(visibleText(page, "2 images")).toBeVisible();
  await page.goto("/library");
  await selectBoth();
  await bar.getByRole("button", { name: "Delete selected images" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(visibleText(page, "No images yet")).toBeVisible();
});

test("composer resolves variables live, reorders, saves and restores versions", async ({ page }) => {
  await signUp(page);
  const path = await createCharacter(page, "Mara");
  await page.goto(`${path}/identity`);
  await page.getByRole("textbox", { name: "Prompt", exact: true }).fill("Mara, a signal engineer");
  await page.getByRole("button", { name: "Save prompt" }).click();
  await expect(visibleText(page, "Base prompt saved")).toBeVisible();

  await page.goto(`/prompts/composer?character=${path.split("/").pop()}`);
  const output = page.getByRole("region", { name: "Final prompt" }).getByTestId("resolved-prompt");
  await expect(output).toContainText("Mara, a signal engineer");
  await expect(output).toContainText("{{scene.description}}");
  await page.getByRole("textbox", { name: "Scene", exact: true }).fill("Rooftop at dusk");
  await expect(output).toContainText("Rooftop at dusk");
  await page.getByRole("switch", { name: "Include Appearance" }).click();
  await page.getByRole("switch", { name: "Include Outfit" }).click();
  await page.getByRole("textbox", { name: "Pose", exact: true }).fill("{{character.name}} leaning");
  await page.getByRole("textbox", { name: "Negative prompt", exact: true }).fill("watermark");
  await expect(page.getByTestId("resolved-negative")).toHaveText("watermark");
  await page.getByRole("button", { name: "Move Character identity down" }).click();
  await page.getByRole("button", { name: "Move Character identity down" }).click();
  await page.getByRole("button", { name: "Move Character identity down" }).click();
  await expect(output).toHaveText("Mara leaning\n\nMara, a signal engineer\n\nRooftop at dusk", { useInnerText: true });
  await page.getByRole("button", { name: "Copy prompt" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Negative prompt: watermark");

  await page.getByRole("button", { name: "Save as template" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Dusk set");
  await page.getByRole("button", { name: "Save prompt" }).click();
  await expect(visibleText(page, "Prompt saved")).toBeVisible();

  await page.goto("/prompts");
  await expect(visibleText(page, "{{character.name}} leaning")).toBeVisible();
  await page.getByRole("button", { name: "Actions for Dusk set" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Prompt", exact: true }).fill("Rewritten");
  await page.getByRole("button", { name: "Save prompt" }).click();
  await expect(visibleText(page, /· v2/)).toBeVisible();
  await page.getByRole("button", { name: "Actions for Dusk set" }).click();
  await page.getByRole("menuitem", { name: "Version history" }).click();
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(visibleText(page, /· v3/)).toBeVisible();
  await expect(visibleText(page, "{{character.name}} leaning")).toBeVisible();
});

test("universe: members, places, events, relationships", async ({ page }) => {
  await signUp(page);
  await createCharacter(page, "Ada");
  await createCharacter(page, "Ben");
  await page.goto("/universes");
  await page.getByRole("button", { name: "New universe" }).click();
  await page.getByRole("textbox", { name: "Name" }).fill("Saltmarsh");
  await page.getByRole("button", { name: "Create universe" }).click();
  await expect(page.getByRole("heading", { name: "Saltmarsh", level: 1 })).toBeVisible();
  for (const name of ["Ada", "Ben"]) {
    await page.getByRole("button", { name: "Add character" }).click();
    await page.getByRole("menuitem", { name }).click();
    await expect(page.getByRole("link", { name })).toBeVisible();
  }
  await page.getByRole("button", { name: "Add relationship" }).click();
  await page.getByRole("combobox", { name: "Character" }).click();
  await page.getByRole("option", { name: "Ada" }).click();
  await page.getByRole("combobox", { name: "Relationship" }).click();
  await page.getByRole("option", { name: "Rival" }).click();
  await page.getByRole("combobox", { name: "With" }).click();
  await page.getByRole("option", { name: "Ben" }).click();
  await page.getByRole("button", { name: "Save relationship" }).click();
  await expect(visibleText(page, "Ada and Ben")).toBeVisible();
  await page.getByRole("button", { name: "Add event" }).click();
  await page.getByRole("textbox", { name: "Event" }).fill("The flood");
  await page.getByRole("button", { name: "Save event" }).click();
  await expect(page.getByRole("heading", { name: "The flood" })).toBeVisible();
});
