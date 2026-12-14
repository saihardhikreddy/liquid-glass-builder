// A tiny highlighter for the HTML, CSS, JS and GLSL shown on the site.
const RE = new RegExp(
  [
    /(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*)/.source,
    /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)/.source,
    /(\b(?:import|from|const|let|new|function|return|await|async|if|else|for|of|export|true|false|null|uniform|float|vec2|vec3|vec4|int|void|out|in|precision|highp|struct)\b)/.source,
    /(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|deg|ms|s|%)?)/.source,
    /(<\/?[a-zA-Z][\w-]*|\/?>)/.source,
  ].join("|"),
  "g"
);
const CLS = ["", "c-com", "c-str", "c-kw", "c-num", "c-tag"];
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

export function highlight(src) {
  let out = "", last = 0;
  for (const m of src.matchAll(RE)) {
    out += esc(src.slice(last, m.index));
    const g = m.findIndex((v, i) => i > 0 && v !== undefined);
    out += `<span class="${CLS[g]}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last));
}

export function copyButton(btn, getText) {
  btn.addEventListener("click", async () => {
    const text = getText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    const old = btn.textContent;
    btn.textContent = "Copied";
    btn.classList.add("ok");
    setTimeout(() => ((btn.textContent = old), btn.classList.remove("ok")), 1400);
  });
}
