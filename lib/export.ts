import type { Line } from "./books";

// A spreadsheet treats a cell starting with these as a formula. Page text can start with any of them.
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

// The reader's lines, one row each. The leading mark makes Excel read Indian scripts correctly.
export function toCsv(lines: Omit<Line, "id" | "book_id">[]) {
  const rows = lines.map((l) => [
    l.body, l.books?.title ?? "", l.books?.author ?? "", l.page ?? "", l.note ?? "", l.tags.join(" "), l.created_at.slice(0, 10),
  ]);
  return "\uFEFF" + [["Line", "Book", "Author", "Page", "Note", "Tags", "Saved on"], ...rows]
    .map((row) => row.map(cell).join(",")).join("\r\n");
}
