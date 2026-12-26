import { describe, expect, it } from "vitest";
import { buildContext, composePrompt, composeTemplate, defaultComponents, describeAppearance, type ComposerCharacter } from "@/lib/prompts/composer";
import { extractVariables, resolveTemplate } from "@/lib/prompts/template";

const character = {
  name: "Mara", alias: null, fictional_age: "34", gender: null, nationality: null, occupation: null, height_cm: 171.5, personality: null,
  base_identity_prompt: "Mara, signal engineer",
  appearance: { face_shape: "Oval", eye_color: "Hazel", hair_color: " ", custom_attributes: { Voice: "Low" } },
} as unknown as ComposerCharacter;
const context = buildContext({ character, outfitDescription: "olive coat", sceneDescription: "" });

describe("resolveTemplate", () => {
  it("replaces variables, tolerating inner whitespace", () => {
    expect(resolveTemplate("{{character.name}} is {{ character.height }}", context)).toEqual({ text: "Mara is 171.5 cm", missing: [] });
  });
  it("keeps and reports unknown and empty variables once", () => {
    expect(resolveTemplate("{{scene.description}} {{nope}} {{nope}}", context)).toEqual({
      text: "{{scene.description}} {{nope}} {{nope}}", missing: ["scene.description", "nope"],
    });
  });
  it("inserts values literally", () => {
    expect(resolveTemplate("{{a}}", { a: "$& {{b}}", b: "no" }).text).toBe("$& {{b}}");
  });
  it("does not read inherited object properties", () => {
    expect(resolveTemplate("{{constructor}}", {}).missing).toEqual(["constructor"]);
  });
  it("lists each variable once", () => expect(extractVariables("{{a.b}} {{ a.b }} {{c}} {d}")).toEqual(["a.b", "c"]));
});

describe("composePrompt", () => {
  it("describes appearance from filled fields and custom attributes", () => {
    expect(describeAppearance(character.appearance)).toBe("face shape: Oval, eye color: Hazel, voice: Low");
  });
  it("respects order and enabled state and separates the negative prompt", () => {
    const result = composePrompt([
      { id: "pose", enabled: true, content: "standing" }, { id: "negative", enabled: true, content: "blurry" },
      { id: "identity", enabled: true, content: "{{character.identity_prompt}}" }, { id: "lighting", enabled: false, content: "{{nope}}" },
    ], context);
    expect(result).toEqual({ positive: "standing\n\nMara, signal engineer", negative: "blurry", missing: [] });
  });
  it("reports what is still missing in the default layout", () => {
    expect(composePrompt(defaultComponents(), context).missing).toEqual(["scene.description"]);
  });
  it("keeps variables when saving as a template", () => {
    expect(composeTemplate(defaultComponents()).content).toContain("{{character.appearance}}");
  });
});
