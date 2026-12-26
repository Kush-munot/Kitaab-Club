import "server-only";

const BASE = "https://api.sarvam.ai/doc-ai/v1/job";

export async function sarvam(path: string, init: RequestInit = {}) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is missing. Add it to .env.local and restart the server.");
  const res = await fetch(BASE + path, {
    ...init,
    cache: "no-store",
    headers: { ...init.headers, "api-subscription-key": key },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`Sarvam ${res.status}: ${body?.message ?? body?.detail ?? body?.error?.message ?? res.statusText}`);
  return body;
}

// The results schema is only partly documented, so collect every block that has text.
export function textOf(results: unknown): string {
  const blocks: { page: number; order: number; text: string }[] = [];
  const walk = (node: unknown, page: number) => {
    if (Array.isArray(node)) return node.forEach((child) => walk(child, page));
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    const p = Number(o.page_number ?? o.page_num ?? page) || page;
    // For a picture, the text is Parse's own description of it, not words on the page.
    if (o.layout_tag === "image") return;
    if (typeof o.text === "string") {
      if (o.text.trim() && o.text.trim() !== "<no_text>") blocks.push({ page: p, order: Number(o.reading_order ?? blocks.length), text: o.text.trim() });
      return;
    }
    Object.values(o).forEach((child) => walk(child, p));
  };
  walk(results, 1);
  return blocks.sort((a, b) => a.page - b.page || a.order - b.order).map((b) => b.text).join("\n\n");
}
