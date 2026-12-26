// Stands in for the Gemini and OpenAI image APIs, so end-to-end tests are free and repeatable.
import { createServer } from "node:http";
import sharp from "sharp";

const picture = async (width, height, background) =>
  (await sharp({ create: { width, height, channels: 3, background } }).png().toBuffer()).toString("base64");

createServer(async (req, res) => {
  const send = (status, body) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  if (req.url === "/health") return send(200, {});
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString());
  await new Promise((resolve) => setTimeout(resolve, 800));

  if (req.url === "/gemini/models/mock-gemini:generateContent" && req.headers["x-goog-api-key"] === "test-gemini-key") {
    const [text, ...images] = body.contents[0].parts;
    if (text.text.includes("BLOCK ME")) return send(200, { candidates: [{ finishReason: "IMAGE_SAFETY" }] });
    if (text.text.includes("NEEDS REFERENCE") && !images.every((i) => i.inline_data.mime_type === "image/jpeg" && i.inline_data.data)) return send(400, { error: { status: "INVALID_ARGUMENT" } });
    if (text.text.includes("NEEDS REFERENCE") && !images.length) return send(400, { error: { status: "INVALID_ARGUMENT" } });
    return send(200, { candidates: [{ finishReason: "STOP", content: { parts: [{ text: "Here it is" }, { inlineData: { mimeType: "image/png", data: await picture(300, 400, "#3a7") } }] } }] });
  }
  if (req.headers.authorization === "Bearer test-openai-key" && body.model === "mock-openai") {
    const expected = body.images?.length ? "/openai/images/edits" : "/openai/images/generations";
    if (req.url !== expected) return send(400, { error: { message: "Wrong endpoint" } });
    const [width, height] = body.size.split("x").map(Number);
    return send(200, { data: await Promise.all(Array.from({ length: body.n }, async () => ({ b64_json: await picture(width, height, "#a53") }))) });
  }
  send(401, { error: { message: "Unexpected request" } });
}).listen(3999, "127.0.0.1");
