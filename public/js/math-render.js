/**
 * MATRIX LEARNING — Safe KaTeX Math Rendering & Safe AI Text Formatter
 */

const KATEX_DELIMITERS = [
  { left: "$$", right: "$$", display: true },
  { left: "\\[", right: "\\]", display: true },
  { left: "$", right: "$", display: false },
  { left: "\\(", right: "\\)", display: false },
];

export function renderMath(element) {
  if (!element) return;
  const run = () => {
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(element, {
          delimiters: KATEX_DELIMITERS,
          throwOnError: false,
          strict: false,
        });
      } catch (err) {
        console.warn("KaTeX render warning:", err);
      }
      return true;
    }
    return false;
  };

  if (!run()) {
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      if (run() || tries >= 25) {
        clearInterval(timer);
      }
    }, 120);
  }
}

function appendTextWithLineBreaks(parent, raw) {
  const lines = String(raw || "").split("\n");
  lines.forEach((line, idx) => {
    if (idx > 0) parent.appendChild(document.createElement("br"));
    if (line) parent.appendChild(document.createTextNode(line));
  });
}

function appendInlineFormatted(parent, text) {
  // Pisahkan **bold**, `code`, dan baris baru tanpa menyentuh HTML mentah (100% aman dari XSS)
  const tokenRegex = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/g;
  let lastIdx = 0;
  let match;
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      appendTextWithLineBreaks(parent, text.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      const strong = document.createElement("strong");
      strong.textContent = token.slice(2, -2);
      parent.appendChild(strong);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      const code = document.createElement("code");
      code.textContent = token.slice(1, -1);
      parent.appendChild(code);
    }
    lastIdx = tokenRegex.lastIndex;
  }
  if (lastIdx < text.length) {
    appendTextWithLineBreaks(parent, text.slice(lastIdx));
  }
}

/**
 * Merender teks dari AI Tutor secara aman:
 * - Tidak pernah menggunakan innerHTML dari respons model.
 * - Melindungi blok rumus LaTeX ($...$, $$...$$) dari pemformatan markdown,
 *   lalu merapikan **bold**, `code`, dan bullet list dengan DOM node aman.
 */
export function renderSafeAiText(container, rawText) {
  const text = typeof rawText === "string" ? rawText : "";
  container.textContent = "";

  // Pisahkan blok LaTeX terlebih dahulu agar karakter * atau _ di dalam rumus tidak terpotong
  const mathRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^$\n]+?\$|\\\([\s\S]*?\\\))/g;
  let lastIdx = 0;
  let match;
  while ((match = mathRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      const plainSegment = text.slice(lastIdx, match.index).replace(/^#{1,4}\s+/gm, "");
      appendInlineFormatted(container, plainSegment);
    }
    container.appendChild(document.createTextNode(match[0]));
    lastIdx = mathRegex.lastIndex;
  }
  if (lastIdx < text.length) {
    const plainSegment = text.slice(lastIdx).replace(/^#{1,4}\s+/gm, "");
    appendInlineFormatted(container, plainSegment);
  }

  renderMath(container);
}
