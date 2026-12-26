const W = 1080, H = 1920, PAD = 110;
const FONT = '"Quicksand", "Noto Sans Devanagari", sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const rows: string[] = [];
  for (const paragraph of text.split("\n")) {
    let row = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (row && ctx.measureText(`${row} ${word}`).width > width) { rows.push(row); row = word; }
      else row = row ? `${row} ${word}` : word;
    }
    if (row) rows.push(row);
  }
  return rows;
}

// Story-sized picture drawn in the browser, so the quote stays word for word.
export async function drawCard(body: string, source: string): Promise<Blob> {
  await Promise.all([document.fonts.load(`700 60px ${FONT}`, body), document.fonts.load(`500 40px ${FONT}`)]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#C2323F";
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "top";

  // Shrink the type until the whole text fits.
  let size = 68, rows: string[] = [];
  for (; size >= 20; size -= 2) {
    ctx.font = `700 ${size}px ${FONT}`;
    rows = wrap(ctx, body, W - PAD * 2);
    if (rows.length * size * 1.55 <= 1300) break;
  }
  const height = rows.length * size * 1.55;
  let y = (H - height) / 2 - 60;
  ctx.fillStyle = "#fff";
  rows.forEach((row) => { ctx.fillText(row, PAD, y); y += size * 1.55; });

  ctx.fillStyle = "#FFE66D";
  ctx.fillRect(PAD, y + 40, 120, 10);
  ctx.font = `700 40px ${FONT}`;
  wrap(ctx, source, W - PAD * 2).slice(0, 2).forEach((row, i) => ctx.fillText(row, PAD, y + 90 + i * 56));
  ctx.fillText("Kitaab Club", PAD, H - PAD - 40);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
}
