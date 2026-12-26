import { describe, expect, it } from "vitest";
import { circleLayout, edgeCurve } from "@/lib/graph";
import { layoutMasonry } from "@/lib/images/masonry";
import { MAX_IMAGE_BYTES, sniffImageType, validateImageFile } from "@/lib/images/validation";

const bytes = (...parts: (string | number)[]) => new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

describe("image validation", () => {
  it("recognizes supported formats by content", () => {
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffImageType(bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffImageType(bytes("RIFF", 0, 0, 0, 0, "WEBP"))).toBe("image/webp");
    expect(sniffImageType(bytes(0, 0, 0, 0x1c, "ftypavif"))).toBe("image/avif");
  });
  it("rejects anything else", () => {
    for (const sample of ["<svg xmlns=", "<html>", "GIF89a", "RIFF0000WAVE", ""]) expect(sniffImageType(bytes(sample))).toBeNull();
  });
  it("checks declared type and size", () => {
    expect(validateImageFile({ type: "image/png", size: MAX_IMAGE_BYTES })).toBeNull();
    expect(validateImageFile({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toMatch(/25 MB/);
    expect(validateImageFile({ type: "image/svg+xml", size: 10 })).toMatch(/JPEG/);
    expect(validateImageFile({ type: "image/png", size: 0 })).toMatch(/empty/);
  });
});

describe("masonry layout", () => {
  it("keeps aspect ratios and fills the shortest column", () => {
    const { boxes, height } = layoutMasonry([{ width: 1, height: 2 }, { width: 1, height: 1 }, { width: 2, height: 1 }], 208, { target: 100, gap: 8 });
    expect(boxes).toEqual([{ x: 0, y: 0, width: 100, height: 200 }, { x: 108, y: 0, width: 100, height: 100 }, { x: 108, y: 108, width: 100, height: 50 }]);
    expect(height).toBe(200);
  });
  it("handles an unmeasured container", () => expect(layoutMasonry([{ width: 1, height: 1 }], 0).boxes).toEqual([]));
});

describe("relationship graph", () => {
  it("centers a single node and separates parallel edges", () => {
    expect(circleLayout(["a"], 100, 60).get("a")).toEqual({ x: 50, y: 30 });
    const [a, b] = [{ x: 0, y: 0 }, { x: 100, y: 0 }];
    expect(edgeCurve(a, b, 0, 2).label).not.toEqual(edgeCurve(a, b, 1, 2).label);
  });
});
