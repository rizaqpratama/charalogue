import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/redirects";
import { attributeRows, characterSchema, relationshipSchema, type CharacterForm } from "@/lib/schemas";
import { escapeLike } from "@/lib/utils";

const blank: CharacterForm = {
  name: "Mara", alias: "", short_description: "", date_of_birth: "", fictional_age: "", gender: "", nationality: "", occupation: "", height_cm: "", weight_kg: "",
  personality: "", mbti: "", biography: "", backstory: "", interests: "", likes: "", dislikes: "", universe_ids: [], tags: [], custom_attributes: [],
};

describe("characterSchema", () => {
  it("needs only a name and stores blanks as null", () => {
    expect(characterSchema.parse(blank)).toMatchObject({ name: "Mara", alias: null, height_cm: null, mbti: null, custom_attributes: {} });
    expect(characterSchema.safeParse({ ...blank, name: "  " }).success).toBe(false);
  });
  it("parses measurements and MBTI", () => {
    expect(characterSchema.parse({ ...blank, height_cm: "171.5", mbti: "infj" })).toMatchObject({ height_cm: 171.5, mbti: "INFJ" });
    for (const height_cm of ["-1", "0", "abc", "1e3", "5000"]) expect(characterSchema.safeParse({ ...blank, height_cm }).success).toBe(false);
    expect(characterSchema.safeParse({ ...blank, mbti: "ABCD" }).success).toBe(false);
  });
});

it("attribute rows become an object and reject duplicates", () => {
  expect(attributeRows.parse([{ key: "Voice", value: "Low" }, { key: "", value: "" }])).toEqual({ Voice: "Low" });
  expect(attributeRows.safeParse([{ key: "a", value: "1" }, { key: "A", value: "2" }]).success).toBe(false);
  expect(attributeRows.safeParse([{ key: "", value: "orphan" }]).success).toBe(false);
});

it("relationships need two characters and a label when custom", () => {
  const [a, b] = [crypto.randomUUID(), crypto.randomUUID()];
  const base = { from_character_id: a, to_character_id: b, type: "friend" as const, custom_label: "", notes: "" };
  expect(relationshipSchema.safeParse(base).success).toBe(true);
  expect(relationshipSchema.safeParse({ ...base, to_character_id: a }).success).toBe(false);
  expect(relationshipSchema.safeParse({ ...base, type: "custom" }).success).toBe(false);
});

it("safeNext only allows local paths", () => {
  expect(safeNext("/characters?q=a")).toBe("/characters?q=a");
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "", null, "/\t/evil.com"]) expect(safeNext(bad)).toBe("/");
});

it("escapeLike neutralizes wildcards", () => expect(escapeLike("50%_a\\")).toBe("50\\%\\_a\\\\"));
