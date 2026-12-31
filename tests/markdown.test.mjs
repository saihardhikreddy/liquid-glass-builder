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
    '<table><thead><tr><th>Project</th><th style="text-align:center">Copy</th></tr></thead><tbody>' +
      '<tr><td><strong>React</strong></td><td style="text-align:center"><code>a|b</code></td></tr>' +
      '<tr><td>Other</td><td style="text-align:center"></td></tr></tbody></table>\n<p>After.</p>'
  );
});

test("a pipe line without a rule under it is still a paragraph", () => {
  assert.equal(renderMarkdown("| not a table |"), "<p>| not a table |</p>");
});

test("table columns follow the rule row's alignment colons", () => {
  const html = renderMarkdown("| a | b | c | d |\n| :--- | :---: | ---: | --- |\n| 1 | 2 | 3 | 4 |");
  assert.match(html, /<th style="text-align:left">a<\/th><th style="text-align:center">b<\/th><th style="text-align:right">c<\/th><th>d<\/th>/);
  assert.match(html, /<td style="text-align:left">1<\/td><td style="text-align:center">2<\/td><td style="text-align:right">3<\/td><td>4<\/td>/);
});

test("bare URLs become links, without the punctuation after them", () => {
  assert.equal(
    renderMarkdown("Credits (MIT, https://github.com/a/b). See https://x.dev/?q=1&r=2, too."),
    '<p>Credits (MIT, <a href="https://github.com/a/b">https://github.com/a/b</a>). ' +
      'See <a href="https://x.dev/?q=1&amp;r=2">https://x.dev/?q=1&amp;r=2</a>, too.</p>'
  );
  // A Markdown link is not linked twice, and a URL in a code span stays code.
  assert.equal(
    renderMarkdown("[site](https://a.b/c) and `https://a.b/c`"),
    '<p><a href="https://a.b/c">site</a> and <code>https://a.b/c</code></p>'
  );
});

test("indented and tilde code fences are code blocks", () => {
  const html = renderMarkdown("1. Install\n   ```\n   npm i\n     --save\n   ```\n2. Run\n");
  assert.match(html, /^<ol><li>Install<\/li><\/ol>\n<pre><code>/);
  assert.doesNotMatch(html, /```/);
  assert.match(html, /npm i\n  --save/);
  assert.match(html, /<ol start="2"><li>Run<\/li><\/ol>$/);
  const tilde = renderMarkdown("~~~\n**not bold**\n~~~\nafter\n");
  assert.doesNotMatch(tilde, /<strong>/);
  assert.match(tilde, /<p>after<\/p>$/);
});
