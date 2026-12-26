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
  const rtl = /\p{Script=Arabic}/u.test(body);
  const height = rows.length * size * 1.55;
  let y = (H - height) / 2 - 60;
  ctx.fillStyle = "#fff";
  ctx.save();
  if (rtl) { ctx.direction = "rtl"; ctx.textAlign = "right"; }
  rows.forEach((row) => { ctx.fillText(row, rtl ? W - PAD : PAD, y); y += size * 1.55; });
  ctx.restore();

  ctx.fillStyle = "#FFE66D";
  ctx.fillRect(PAD, y + 40, 120, 10);
  ctx.font = `700 40px ${FONT}`;
  wrap(ctx, source, W - PAD * 2).slice(0, 2).forEach((row, i) => ctx.fillText(row, PAD, y + 90 + i * 56));
  ctx.fillText("Kitaab Club", PAD, H - PAD - 40);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
}

// A badge to share. `icon` is the badge's SVG path, drawn in a 24 by 24 box.
export async function drawBadge(icon: string, name: string, how: string): Promise<Blob> {
  await Promise.all([document.fonts.load(`700 90px ${FONT}`), document.fonts.load(`500 44px ${FONT}`)]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1D1D1B";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#FFE66D";
  ctx.beginPath();
  ctx.arc(W / 2, 760, 300, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(W / 2 - 180, 580);
  ctx.scale(15, 15);
  ctx.strokeStyle = "#1D1D1B";
  ctx.lineWidth = 1.8;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke(new Path2D(icon));
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText("BADGE EARNED", W / 2, 1150);
  ctx.fillStyle = "#fff";
  ctx.font = `700 110px ${FONT}`;
  ctx.fillText(name, W / 2, 1230);
  ctx.font = `500 44px ${FONT}`;
  ctx.fillText(how, W / 2, 1390);
  ctx.fillStyle = "#FFE66D";
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText("Kitaab Club", W / 2, H - PAD - 40);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
}
