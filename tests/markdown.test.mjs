import { test } from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown } from "../js/markdown.js";

test("bold and links render outside code spans", () => {
  assert.equal(
    renderMarkdown("Use **bold** and [docs](https://example.com)."),
    '<p>Use <strong>bold</strong> and <a href="https://example.com">docs</a>.</p>'
  );
});

test("markdown inside a code span stays literal", () => {
  assert.equal(
    renderMarkdown("Glob `src/**/*.js` or `**x**` and `[a](https://b.c)`"),
    "<p>Glob <code>src/**/*.js</code> or <code>**x**</code> and <code>[a](https://b.c)</code></p>"
  );
});

test("code spans are still escaped", () => {
  assert.equal(renderMarkdown("`<div>`"), "<p><code>&lt;div&gt;</code></p>");
});

test("front matter, headings and lists", () => {
  const html = renderMarkdown("---\nname: x\n---\n# Title\n- a\n- b\n");
  assert.equal(html, '<div class="fm">name: x</div>\n<h1>Title</h1>\n<ul><li>a</li><li>b</li></ul>');
});

test("an ordered list split by a code fence keeps counting", () => {
  const html = renderMarkdown("1. Install\n```\nnpm i\n```\n2. Run\n");
  assert.match(html, /^<ol><li>Install<\/li><\/ol>/);
  assert.match(html, /<ol start="2"><li>Run<\/li><\/ol>$/);
});

test("a pipe table renders as a table, pipes in code spans stay in their cell", () => {
  assert.equal(
    renderMarkdown("| Project | Copy |\n| --- | :---: |\n| **React** | `a|b` |\n| Other |\n\nAfter."),
    "<table><thead><tr><th>Project</th><th>Copy</th></tr></thead><tbody>" +
      "<tr><td><strong>React</strong></td><td><code>a|b</code></td></tr>" +
      "<tr><td>Other</td><td></td></tr></tbody></table>\n<p>After.</p>"
  );
});

test("a pipe line without a rule under it is still a paragraph", () => {
  assert.equal(renderMarkdown("| not a table |"), "<p>| not a table |</p>");
});
