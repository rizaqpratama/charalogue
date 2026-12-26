import { afterEach, describe, expect, it, vi } from "vitest";
import { buildInstruction, generatedAsset, type GenerationRequest } from "@/lib/generation";
import { dailyLimit, listProviderOptions } from "@/server/generation/config";
import { googleProvider } from "@/server/generation/google";
import { openaiProvider } from "@/server/generation/openai";

const request: GenerationRequest = { prompt: "On a pier", negativePrompt: "text", references: [], aspectRatio: "16:9", quality: "high", count: 2 };
const reference = { data: Buffer.from("ref"), mimeType: "image/jpeg" };
const signal = new AbortController().signal;
const b64 = Buffer.from("img").toString("base64");
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const stub = (...replies: Response[]) => {
  const mock = vi.fn<typeof fetch>();
  replies.forEach((r) => mock.mockResolvedValueOnce(r));
  vi.stubGlobal("fetch", mock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  return { mock, sent: (i = 0) => ({ url: String(mock.mock.calls[i][0]), body: JSON.parse(String(mock.mock.calls[i][1]!.body)) }) };
};
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const openai = openaiProvider("key", "m", "https://o.test/v1");
const google = googleProvider("key", "m", "https://g.test/v1");
const image = { candidates: [{ content: { parts: [{ thought: true, inlineData: { data: "ZHJhZnQ=" } }, { inlineData: { data: b64 } }] } }] };

describe("instructions", () => {
  it("adds consistency guidance only with references, and exclusions only when given", () => {
    expect(buildInstruction(" A ", "", 0)).toBe("A");
    expect(buildInstruction("A", "text", 2)).toMatch(/^The attached images are references[\s\S]*\n\nA\n\nAvoid: text$/);
  });
  it("marks every generated image unreviewed", () => expect(generatedAsset("c", null)).toMatchObject({ source: "generated", approval_status: "unreviewed" }));
});

describe("OpenAI", () => {
  it("uses the edits endpoint only when there are references", async () => {
    const { sent } = stub(reply({ data: [{ b64_json: b64 }, { b64_json: b64 }] }), reply({ data: [{ b64_json: b64 }] }));
    expect((await openai.generate(request, signal)).images).toHaveLength(2);
    expect(sent()).toMatchObject({ url: "https://o.test/v1/images/generations", body: { n: 2, size: "1536x864", quality: "high" } });
    expect((await openai.generate({ ...request, references: [reference] }, signal)).problem).toBe("OpenAI returned 1 of 2 images.");
    expect(sent(1)).toMatchObject({ url: "https://o.test/v1/images/edits", body: { images: [{ image_url: "data:image/jpeg;base64,cmVm" }] } });
  });
  it("explains failures without leaking the provider's text", async () => {
    stub(reply({ error: { code: "moderation_blocked" } }, 400), reply({ error: { code: "insufficient_quota" } }, 429), reply({ error: { message: "Incorrect API key provided: sk-secret" } }, 401));
    await expect(openai.generate(request, signal)).rejects.toThrow("safety filter");
    await expect(openai.generate(request, signal)).rejects.toThrow("out of credit");
    await expect(openai.generate(request, signal)).rejects.toThrow(/^OpenAI refused the request\. Check the API key/);
  });
});

describe("Gemini", () => {
  it("sends references inline and skips draft images", async () => {
    const { mock, sent } = stub(reply(image), reply(image));
    const { images } = await google.generate({ ...request, references: [reference] }, signal);
    expect(images.map(String)).toEqual(["img", "img"]);
    expect(mock).toHaveBeenCalledTimes(2);
    expect(sent().url).toBe("https://g.test/v1/models/m:generateContent");
    expect(sent().body.contents[0].parts[1]).toEqual({ inline_data: { mime_type: "image/jpeg", data: "cmVm" } });
    expect(sent().body.generationConfig.imageConfig).toEqual({ aspectRatio: "16:9", imageSize: "2K" });
  });
  it("keeps partial results and reports blocks", async () => {
    stub(reply(image), reply({}, 503));
    expect(await google.generate(request, signal)).toMatchObject({ images: [expect.anything()], problem: expect.stringContaining("1 of 2") });
    stub(reply({ promptFeedback: { blockReason: "SAFETY" } }));
    await expect(google.generate({ ...request, count: 1 }, signal)).rejects.toThrow("safety filter");
  });
});

describe("configuration", () => {
  it("offers only providers with a key, and never exposes it", () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "sk-secret");
    expect(listProviderOptions().map((p) => p.id)).toEqual(["openai"]);
    expect(JSON.stringify(listProviderOptions())).not.toContain("sk-secret");
  });
  it("refuses a malformed limit instead of ignoring it", () => {
    vi.stubEnv("GENERATION_DAILY_LIMIT", ""); expect(dailyLimit()).toBe(20);
    vi.stubEnv("GENERATION_DAILY_LIMIT", "0"); expect(dailyLimit()).toBe(0);
    vi.stubEnv("GENERATION_DAILY_LIMIT", "lots"); expect(() => dailyLimit()).toThrow();
  });
});
