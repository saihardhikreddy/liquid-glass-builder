---
name: "apple-liquid-glass-builder"
description: "Builds Apple-style liquid glass components from scratch in pure CSS, raw WebGL2 or Three.js (refraction, frost, rim light, gooey merge, spring motion, page sweep) for any web app or page."
---

# Apple-style liquid glass, from scratch

Use this when the user wants liquid glass buttons, cards, tabs, toolbars or panels in their own app or page and does not want a kit dependency. (If they want the ready-made React kit, use the `liquid-glass` skill instead.) Write original code; do not copy any kit's shader.

## 1. Pick the tier

- **Tier 1, CSS only** (any stack, cheapest): `backdrop-filter: blur(8px) saturate(180%)`, a translucent fill, a 1px inner highlight and a soft shadow. Good for nav bars and cards.
- **Tier 2, SVG displacement** (Chromium only): Tier 1 plus `backdrop-filter: url(#glass)` where the filter uses `feDisplacementMap` driven by an edge-gradient map to bend the edges. Falls back to Tier 1 elsewhere.
- **Tier 3, WebGL2** (true refraction, merge, colour fringe): a canvas behind or over the control that samples a texture of the background. Use for hero buttons, tabs with a travelling lens, and gooey droplets.

Always ship Tier 1 as the fallback, and honour `prefers-reduced-motion` by freezing animation.

## 2. Tier 3 pipeline

1. **Background texture.** WebGL cannot read the page. Either (a) the glass sits over a known background (an image, video or gradient you also draw into the canvas), or (b) rasterise the region behind it (html-to-image / `html2canvas`) and re-upload on scroll, resize or content change, throttled. Prefer (a) when possible.
2. **Shape as a signed distance field.** Rounded box SDF with per-corner radius:
```glsl
float sdRoundBox(vec2 p, vec2 b, vec4 r){
  r.xy = (p.x>0.0)?r.xy:r.zw; r.x = (p.y>0.0)?r.x:r.y;
  vec2 q = abs(p)-b+r.x;
  return min(max(q.x,q.y),0.0)+length(max(q,0.0))-r.x;
}
```
3. **Merge (gooey droplets).** Combine shapes with a polynomial smooth minimum; larger `k` = softer neck.
```glsl
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }
```
4. **Refraction.** Turn the distance into an edge factor `e = clamp(1.0 + d/edgeWidth, 0.0, 1.0)` (0 inside, 1 at rim). Normal = normalized SDF gradient (central differences). Offset the UV inward: `uv - n * strength * pow(e, curve)`, and magnify the centre slightly (`uv = c + (uv-c)/(1.0+mag)`). Typical: strength 0.02-0.05, curve 2-3.
5. **Chromatic fringe.** Sample R, G, B with offsets scaled 1.0 / 1.015 / 1.03 of the refraction vector, only near the rim.
6. **Frost.** Blur by averaging 16-32 samples on a golden-angle spiral (`angle = i*2.39996`, `radius = sqrt(i/N)*blur`). Keep blur small (2-6px) so it still reads as glass.
7. **Light.** Add a rim highlight (`smoothstep` on `e` near 1, brighter on the top-left edge), a Fresnel term `pow(1.0 - nz, 5.0)` using a fake z from `e`, an optional tint (`mix(col, tint, tintAmt)`) and a soft outer shadow drawn outside the SDF.
8. **Alpha.** `alpha = 1.0 - smoothstep(-1.0, 1.0, d)` for an anti-aliased edge.

Render with one full-screen triangle and pass rects, radii and droplet positions as uniforms (cap at ~8 shapes). Use `devicePixelRatio` and pause the loop when nothing moves.

## 2b. Full CSS recipe (Tier 1 + 2)

```css
.glass{position:relative;border-radius:999px;background:rgba(255,255,255,.12);
  backdrop-filter:blur(6px) saturate(180%);-webkit-backdrop-filter:blur(6px) saturate(180%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(0,0,0,.08),0 8px 24px rgba(0,0,0,.18);}
.glass::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;
  background:linear-gradient(135deg,rgba(255,255,255,.7),rgba(255,255,255,0) 40%,rgba(255,255,255,.25));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;}
.glass.tinted{background:color-mix(in srgb,var(--glass-tint,#0a84ff) 55%,transparent);}
@supports (backdrop-filter:url(#x)){.glass.refract{backdrop-filter:url(#lg-refract) blur(4px) saturate(180%);}}
```
SVG filter for Tier 2: `<filter id="lg-refract"><feImage href="edge-map.png" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="40" xChannelSelector="R" yChannelSelector="G"/></filter>`. Generate the edge map (red = x push, green = y push, 128 = none, stronger at the rim) on a canvas at the element's size.

## 2c. Three.js version

Use when the page already runs Three.js or the glass floats in a 3D scene.

- **2D UI glass:** an orthographic camera and one `PlaneGeometry` per control with a `ShaderMaterial` carrying the Tier 3 fragment shader. Feed the background as `uniforms.tBg` from a `WebGLRenderTarget`: render the scene without the glass into it first, then render the glass layer sampling it with `gl_FragCoord.xy / uResolution`.
- **3D glass objects:** start with `MeshPhysicalMaterial({ transmission:1, roughness:0.08, thickness:0.6, ior:1.45, dispersion:0.3, clearcoat:1, envMap })`, with a rounded box from `RoundedBoxGeometry` (three/examples). For the Apple rim look, add `onBeforeCompile` to boost the Fresnel rim, or use drei's `MeshTransmissionMaterial` in React Three Fiber (`chromaticAberration`, `anisotropicBlur`, `distortion`).
- **Gooey merge in 3D:** use `MarchingCubes` (three/examples) with metaballs, or keep the merge in a 2D SDF shader on a plane.
- Drive sizes and positions with the same springs in `renderer.setAnimationLoop`, and stop the loop when it is idle.
- Fall back to the CSS recipe when `WebGL2` is missing.

## 3. Motion: springs, not easing

Animate every property (width, height, droplet position, lens x) with a damped spring integrated per frame:
```js
function spring(s, target, dt, w=14, z=0.6){ const a = -2*z*w*s.v - w*w*(s.x-target); s.v += a*dt; s.x += s.v*dt; }
```
Starting values: press w16 z0.6; hover width w17 z0.42 and height w12 z0.35 (different, so the glass wobbles); droplet out w5 z0.72; droplet in w13 z0.7; tab lens w14 z0.65. Clamp `dt` to 1/30 and sub-step for stability.

## 3b. Page sweep transition

For the one action that changes the whole screen (sign in, pay, publish), turn the page behind a band of colour that starts at the control:

1. While the work runs, lean the page slightly toward the band's origin (`transform: scale(.985) translate(...)` on a spring).
2. When the work succeeds, draw a full-screen overlay (a WebGL plane, or a CSS `clip-path: circle()` / `inset()` animated on a spring) whose front edge is a wavy band of four colours, from deep at the back to pale at the front. Add a soft blur and a refraction offset at the front edge so it reads as glass.
3. Behind the band, apply the change (navigate, swap state), then let the band pass off-screen and remove the overlay.
4. Origin: the control's centre, or `top`/`bottom`/`left`/`right`. Use one per app, not one per screen. With reduced motion, cross-fade instead.

## 4. Apple-like design rules

- Glass on controls (buttons, toolbars, tabs, sliders, menus); plain panels for sidebars and content areas.
- Clear glass needs something to bend. Over a flat colour, use a tinted variant.
- Pill or continuous corners; one control height per row (40 or 48px); at least 8px between separate glass pieces, or merge them into one group.
- Text on clear glass picks light or dark from the average luminance behind it; keep contrast at WCAG AA.
- Subtle: refraction at the rim only, small blur, light shadow.

## 5. Deliver per stack

- **React:** a `<Glass>` component that owns a canvas, a ResizeObserver and a spring loop; props `tint`, `blur`, `radius`, `material: 'clear' | 'tinted'`.
- **Vanilla / any page:** a custom element `<glass-panel>` with the same attributes.
- **Native apps:** on iOS 26+ use SwiftUI `.glassEffect()`; on Android or Flutter, use a shader (AGSL `RuntimeShader` / Flutter `FragmentProgram`) with the same SDF, refraction and spring steps.

## Before finishing

Check the fallback renders without WebGL, reduced motion freezes the animation, text contrast passes, the loop sleeps when idle, and resize and scroll update the background texture.