import { highlight } from "./highlight.js";

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Code spans are cut out first so that ** or [x](url) inside backticks stays literal.
function inline(s) {
  const parts = s.split(/(`[^`]+`)/);
  return parts
    .map((p, i) =>
      i % 2
        ? `<code>${esc(p.slice(1, -1))}</code>`
        : esc(p)
            .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
            .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
    )
    .join("");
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
  const flushList = () => { if (list) out.push(`<${list.tag}${list.start > 1 ? ` start="${list.start}"` : ""}>${list.items.map((x) => `<li>${inline(x)}</li>`).join("")}</${list.tag}>`); list = null; };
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
      // Keep the number an ordered list starts at, so steps split by a code fence
      // (1. ... ```...``` 2. ...) don't restart at 1.
      if (!list || list.tag !== tag) { flushList(); list = { tag, items: [], start: m[1] ? Number(m[1]) : 1 }; }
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
