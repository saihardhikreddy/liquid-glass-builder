import { highlight, copyButton } from "./highlight.js";
import "./nav.js";

const SKILL_URL = new URL("../skill/apple-liquid-glass-builder/SKILL.md", import.meta.url).href;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
}

/** Just enough Markdown for SKILL.md: front matter, headings, lists, code fences, paragraphs. */
export function renderMarkdown(src) {
  const out = [];
  let text = src.replace(/\r\n/g, "\n");
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (fm) {
    out.push(`<div class="fm">${esc(fm[1])}</div>`);
    text = text.slice(fm[0].length);
  }
  const lines = text.split("\n");
  let i = 0, para = [], list = null;
  const flushPara = () => { if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`); para = []; };
  const flushList = () => { if (list) out.push(`<${list.tag}>${list.items.map((x) => `<li>${inline(x)}</li>`).join("")}</${list.tag}>`); list = null; };
  while (i < lines.length) {
    const line = lines[i];
    let m;
    if ((m = line.match(/^```(\w*)/))) {
      flushPara(); flushList();
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) buf.push(lines[i++]);
      out.push(`<pre><code>${highlight(buf.join("\n"))}</code></pre>`);
      i++;
      continue;
    }
    if ((m = line.match(/^(#{1,4})\s+(.*)/))) {
      flushPara(); flushList();
      const n = m[1].length;
      out.push(`<h${n}>${inline(m[2])}</h${n}>`);
    } else if ((m = line.match(/^\s*(?:[-*]|(\d+)\.)\s+(.*)/))) {
      flushPara();
      const tag = m[1] ? "ol" : "ul";
      if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
      list.items.push(m[2]);
    } else if (/^\s+\S/.test(line) && list) {
      list.items[list.items.length - 1] += " " + line.trim();
    } else if (!line.trim()) {
      flushPara(); flushList();
    } else {
      flushList();
      para.push(line.trim());
    }
    i++;
  }
  flushPara(); flushList();
  return out.join("\n");
}

const target = document.getElementById("skill-md");
let raw = "";
try {
  raw = await (await fetch(SKILL_URL)).text();
  target.innerHTML = renderMarkdown(raw);
} catch {
  target.innerHTML = `Could not load SKILL.md. <a href="${SKILL_URL}">Open it directly</a>.`;
}
copyButton(document.getElementById("copy-skill"), () => raw);

const cmd = `mkdir -p ~/.claude/skills/apple-liquid-glass-builder
curl -fsSL ${SKILL_URL} \\
  -o ~/.claude/skills/apple-liquid-glass-builder/SKILL.md`;
document.getElementById("install-cmd").innerHTML = highlight(cmd);
copyButton(document.getElementById("copy-install"), () => cmd);
