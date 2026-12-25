import { describe, expect, it } from "vitest";
import { buildTheme, contrast } from "../src/lib/theme.ts";

describe("brand colours", () => {
  const colours = ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#808080", "#f2a900", "#ffc0cb"];
  for (let r = 0; r <= 255; r += 51) for (let g = 0; g <= 255; g += 51) for (let b = 0; b <= 255; b += 51)
    colours.push("#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join(""));

  it(`stay readable for ${colours.length} brand colours`, () => {
    for (const brand of colours) {
      const t = buildTheme({ brand });
      expect(contrast(t.onBrand, t.brand), `label on ${brand}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.onBrand, t.brandHover), `label on hover ${brand}`).toBeGreaterThanOrEqual(4.5);
      for (const bg of [t.surface, t.background, t.tint, t.tintStrong]) {
        expect(contrast(t.text, bg), `text ${brand}`).toBeGreaterThanOrEqual(7);
        expect(contrast(t.muted, bg), `muted ${brand}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.brandText, bg), `brand text ${brand}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.focus, bg), `focus ${brand}`).toBeGreaterThanOrEqual(3);
        expect(contrast(t.control, bg), `control ${brand}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
