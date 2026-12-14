// Procedural backdrops: colour, shapes and type for the glass to bend.
const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const THEMES = {
  aurora: { base: ["#0b1026", "#1a1446"], blobs: ["#7c5cff", "#00d4ff", "#ff4fd8", "#3dffa8"], word: "refract" },
  sunset: { base: ["#2a0a1f", "#5a1a1a"], blobs: ["#ff7a45", "#ffcf5c", "#ff3d7f", "#8a5cff"], word: "warm" },
  ocean: { base: ["#021b2b", "#06324a"], blobs: ["#00b3ff", "#00ffd0", "#3a6bff", "#9be7ff"], word: "depth" },
  citrus: { base: ["#14200a", "#2b3a0a"], blobs: ["#c6ff3d", "#ffe14d", "#3dffb0", "#ff9e3d"], word: "zest" },
  dusk: { base: ["#120d1f", "#241536"], blobs: ["#ff6ad5", "#c774e8", "#ad8cff", "#8795e8"], word: "glow" },
  ember: { base: ["#1a0a05", "#2e0f08"], blobs: ["#ff5f2e", "#ffb02e", "#ff2e63", "#ffd27a"], word: "heat" },
  mint: { base: ["#06201b", "#0b2f2a"], blobs: ["#3dffcf", "#66b3ff", "#c3ff8f", "#00e0a4"], word: "fresh" },
  grid: { base: ["#0c0d11", "#101218"], blobs: ["#3a6bff", "#7c5cff", "#00b3ff", "#ff4fd8"], word: "glass", blobAlpha: "30", shapes: 0.5, gridAlpha: 0.12 },
  light: { base: ["#f4f1ec", "#e9eef7"], blobs: ["#7cc4ff", "#ffb3d9", "#b4a1ff", "#7ff0d0"], word: "light", light: true },
  night: { base: ["#07080b", "#0b0c11"], blobs: ["#2b5cff", "#7c5cff", "#00b3ff", "#ff4fd8"], word: false, blobAlpha: "38", shapes: 0, gridAlpha: 0.06 },
};

function rand(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function backdrop(themeName = "aurora", opts = {}) {
  const t = THEMES[themeName] || THEMES.aurora;
  return (ctx, w, h) => {
    const r = rand(opts.seed ?? themeName.length * 977);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, t.base[0]);
    g.addColorStop(1, t.base[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft colour fields.
    ctx.globalCompositeOperation = t.light ? "multiply" : "lighter";
    for (let i = 0; i < 7; i++) {
      const x = r() * w, y = r() * h, rad = (0.25 + r() * 0.35) * Math.max(w, h);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const c = t.blobs[i % t.blobs.length];
      rg.addColorStop(0, c + (opts.blobAlpha ?? t.blobAlpha ?? (t.light ? "aa" : "88")));
      rg.addColorStop(1, c + "00");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.globalCompositeOperation = "source-over";

    // Fine grid so refraction reads.
    ctx.strokeStyle = t.light ? `rgba(0,0,0,${t.gridAlpha ?? 0.06})` : `rgba(255,255,255,${t.gridAlpha ?? 0.08})`;
    ctx.lineWidth = 1;
    const step = opts.grid ?? 28;
    ctx.beginPath();
    for (let x = (w % step) / 2; x < w; x += step) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
    for (let y = (h % step) / 2; y < h; y += step) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
    ctx.stroke();

    // Crisp shapes: rings, bars and dots.
    const nShapes = Math.round(5 * (opts.shapes ?? t.shapes ?? 1));
    for (let i = 0; i < nShapes; i++) {
      ctx.strokeStyle = t.blobs[i % 4];
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 6 + r() * 10;
      ctx.beginPath();
      ctx.arc(r() * w, r() * h, 20 + r() * 70, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < Math.round(nShapes * 1.2); i++) {
      ctx.fillStyle = t.blobs[(i + 1) % 4];
      ctx.globalAlpha = 0.75;
      ctx.save();
      ctx.translate(r() * w, r() * h);
      ctx.rotate((r() - 0.5) * 1.4);
      ctx.fillRect(-60, -6, 120 + r() * 120, 12);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = t.light ? "rgba(0,0,0,.25)" : "rgba(255,255,255,.55)";
    for (let y = 14; y < h; y += 22) for (let x = 14; x < w; x += 22) if (r() < 0.08) ctx.fillRect(x, y, 2, 2);

    // Big type.
    if (opts.headline) {
      drawHeadline(ctx, w, h, opts.headline, opts);
    } else if (opts.word !== false && t.word !== false) {
      const word = opts.word ?? t.word;
      const size = Math.min(w / (word.length * 0.62), h * 0.55);
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = t.light ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.14)";
      ctx.fillText(word, w / 2, h * (opts.wordY ?? 0.5));
    }
  };
}

function drawHeadline(ctx, w, h, lines, opts) {
  const size = Math.min((opts.headlineWidth ?? w) / 8.2, h / (lines.length * 1.6), 128);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${size}px ${FONT}`;
  const cy = h * (opts.headlineY ?? 0.4);
  const cx = opts.headlineX ?? w / 2;
  lines.forEach((line, i) => {
    const y = cy + (i - (lines.length - 1) / 2) * size * 1.02;
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.fillText(line, cx + 2, y + 4);
    const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "#dfe7ff");
    ctx.fillStyle = g;
    ctx.fillText(line, cx, y);
  });
  if (opts.kicker) {
    ctx.font = `600 ${Math.max(13, size * 0.17)}px ${FONT}`;
    ctx.fillStyle = "rgba(255,255,255,.78)";
    ctx.fillText(opts.kicker, cx, cy + (lines.length / 2) * size * 1.02 + size * 0.32);
  }
}

/** The page's own colour and a fine grid centred on the glass, fading to nothing at its edge. */
export function plainBackdrop({ light = false, color, grid = true, cols = 13, rows = 7, cell = 40 } = {}) {
  return (ctx, w, h) => {
    ctx.fillStyle = color ?? (light ? "#ffffff" : "#0b0b0d");
    ctx.fillRect(0, 0, w, h);
    if (!grid) return;
    const x0 = Math.round(w / 2 - (cols * cell) / 2), y0 = Math.round(h / 2 - (rows * cell) / 2);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const d = Math.hypot((c - (cols - 1) / 2) / (cols / 2), (r - (rows - 1) / 2) / (rows / 2));
      const a = Math.min(1, Math.max(0, (1 - d) / 0.45)) * 0.1;
      if (a <= 0) continue;
      ctx.fillStyle = light ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
      ctx.fillRect(x0 + c * cell, y0 + r * cell, cell, 1);
      ctx.fillRect(x0 + c * cell, y0 + r * cell, 1, cell);
    }
  };
}
