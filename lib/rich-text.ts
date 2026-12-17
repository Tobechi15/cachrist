const ALLOWED_TAGS = new Set([
  "p", "br", "div", "strong", "b", "em", "i", "u", "ul", "ol", "li", "a", "blockquote", "h3", "h4",
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (!href) return null;
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(href)) return href;
  return null;
}

/**
 * Whitelists formatting tags produced by the admin rich text editor.
 * All attributes are removed except a safe href on links, so script/event handler injection is not possible.
 */
export function sanitizeRichText(input: unknown, maxLength = 12000): string {
  let html = String(input ?? "");
  if (!html) return "";
  if (html.length > maxLength * 2) html = html.slice(0, maxLength * 2);

  html = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|template)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|template)[^>]*\/?>/gi, "");

  html = html.replace(/<\s*(\/?)\s*([a-zA-Z0-9]+)([^>]*)>/g, (_match, closing: string, rawName: string, attrs: string) => {
    const name = rawName.toLowerCase();
    if (!ALLOWED_TAGS.has(name)) return "";
    if (closing) return `</${name}>`;
    if (name === "br") return "<br>";
    if (name === "a") {
      const match = attrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const href = safeHref(match?.[1] ?? match?.[2] ?? match?.[3] ?? "");
      return href ? `<a href="${href.replace(/"/g, "&quot;")}">` : "<a>";
    }
    return `<${name}>`;
  });

  if (html.length > maxLength) {
    html = html.slice(0, maxLength).replace(/<[^>]*$/, "");
  }
  return html.trim();
}

/** Renders existing plain-text records (for example seeded descriptions) as paragraphs; HTML records pass through. */
export function richTextForDisplay(input: string): string {
  if (!input) return "";
  if (/<[a-z][\s\S]*>/i.test(input)) return input;
  return input
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function richTextLength(input: string): number {
  return input.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().length;
}
