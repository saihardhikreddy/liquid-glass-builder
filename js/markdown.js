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
            // [text](url), and a bare https:// URL as GitHub shows it: a link, without the
            // full stop or bracket that follows it ("(MIT, https://github.com/x/y).").
            .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)|\bhttps?:\/\/[^\s<]*[^\s<.,;:!?)'"]/g,
              (m, text, url) => (url ? `<a href="${url}">${text}</a>` : `<a href="${m}">${m}</a>`))
    )
    .join("");
}

// Cells of a "| a | b |" table row. A pipe inside a code span is part of the cell, not a border.
function cells(line) {
  const row = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const out = [];
  let cell = "", code = false;
  for (const ch of row) {
    if (ch === "`") code = !code;
    if (ch === "|" && !code) { out.push(cell.trim()); cell = ""; } else cell += ch;
  }
  out.push(cell.trim());
  return out;
}

const TABLE_RULE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

// Column alignment from the rule row: ":---" left, ":---:" center, "---:" right, "---" none.
function aligns(rule) {
  return cells(rule).map((c) => {
    const l = c.startsWith(":"), r = c.endsWith(":");
    return l && r ? "center" : r ? "right" : l ? "left" : "";
  });
}

/** Just enough Markdown for SKILL.md: front matter, headings, lists, code fences, tables, paragraphs. */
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
    // A fence may be indented (a code block inside a numbered step) and may use ~~~. Only a
    // fence at column 0 used to count, so an indented block came out as a paragraph with its
    // ``` marks, and its lines were joined onto the list item.
    if ((m = line.match(/^( *)(`{3,}|~{3,})(\w*)/))) {
      flushPara(); flushList();
      const indent = m[1].length, fence = m[2];
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith(fence)) {
        const l = lines[i++];
        // Drop the fence's own indent from each line, as CommonMark does.
        buf.push(l.slice(Math.min(indent, l.length - l.trimStart().length)));
      }
      out.push(`<pre><code>${highlight(buf.join("\n"))}</code></pre>`);
      i++;
      continue;
    }
    // A table: a "| ... |" header row, then a "| --- | --- |" rule. SKILL.md's "which assets to
    // copy" table used to come out as one paragraph of pipes.
    if (line.trim().startsWith("|") && i + 1 < lines.length && TABLE_RULE.test(lines[i + 1])) {
      flushPara(); flushList();
      const head = cells(line);
      const align = aligns(lines[i + 1]);
      const body = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) body.push(cells(lines[i++]));
      const open = (tag, k) => (align[k] ? `<${tag} style="text-align:${align[k]}">` : `<${tag}>`);
      const row = (r, tag) => `<tr>${head.map((_, k) => `${open(tag, k)}${inline(r[k] ?? "")}</${tag}>`).join("")}</tr>`;
      out.push(`<table><thead>${row(head, "th")}</thead><tbody>${body.map((r) => row(r, "td")).join("")}</tbody></table>`);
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
