// Tuned settings from Glass Studio (https://liquid-glass-builder.vercel.app/docs/studio), for
// lib/liquid-glass.js. Spread one into a component, and pass its `light` to createStage:
//
//   import { createStage, GlassLens } from "./liquid-glass.js";
//   import { PRESETS, SHAPES, studioBackdrop } from "./glass-presets.js";
//   const p = PRESETS.clear;
//   const stage = createStage(el, { background: studioBackdrop(), light: { rim: p.rim, shadow: p.shadow } });
//   new GlassLens(stage, { ...p, width: SHAPES[p.shape][0], height: SHAPES[p.shape][1], radius: SHAPES[p.shape][2] });
//
// MIT, https://github.com/saihardhikreddy/liquid-glass-builder

/** width, height, corner radius (px) */
export const SHAPES = { pill: [240, 96, 999], card: [300, 190, 34], circle: [150, 150, 999], tile: [180, 180, 44] };

export const PRESETS = {
  clear: { shape: "pill", refraction: 34, frost: 1.5, chroma: 2.5, magnify: 0.12, tint: "#ffffff", tintAmount: 0, rim: 1, shadow: 0.16 },
  frosted: { shape: "card", refraction: 18, frost: 9, chroma: 1, magnify: 0.04, tint: "#ffffff", tintAmount: 0.14, rim: 0.8, shadow: 0.2 },
  tinted: { shape: "pill", refraction: 26, frost: 3, chroma: 1.5, magnify: 0.06, tint: "#0a84ff", tintAmount: 0.55, rim: 1, shadow: 0.22 },
  lens: { shape: "circle", refraction: 60, frost: 0, chroma: 5, magnify: 0.32, tint: "#ffffff", tintAmount: 0, rim: 1.3, shadow: 0.12 },
};

/**
 * The backdrop the site's previews use: the page colour plus a fine grid that fades out from
 * the centre, so clear glass has lines to bend. Pass the result as createStage's `background`.
 */
export function studioBackdrop({ dark = matchMedia("(prefers-color-scheme: dark)").matches, step = 40, page } = {}) {
  return (ctx, w, h) => {
    ctx.fillStyle = page || (dark ? "#121315" : "#ececee");
    ctx.fillRect(0, 0, w, h);
    const fg = dark ? "255,255,255" : "0,0,0";
    for (let x = (w / 2) % step; x < w; x += step)
      for (let y = (h / 2) % step; y < h; y += step) {
        const d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2));
        const a = Math.max(0, Math.min(1, (1 - d) / 0.45)) * 0.1;
        ctx.fillStyle = `rgba(${fg},${a})`;
        ctx.fillRect(x, y, step, 1);
        ctx.fillRect(x, y, 1, step);
      }
  };
}
