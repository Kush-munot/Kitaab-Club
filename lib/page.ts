// Document-scanner steps: find the page in a photo and flatten it.
export type Point = { x: number; y: number };
// Corners clockwise from top left.
export type Quad = [Point, Point, Point, Point];

const STEP = 8, SHRINK = 2;

// The largest light, nearly colourless area. Returns null when there is no clear page.
export function findPage(rgba: Uint8ClampedArray, width: number, height: number): Quad | null {
  const cols = Math.floor(width / STEP), rows = Math.floor(height / STEP);
  let paper = new Uint8Array(cols * rows);
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      let light = 0;
      for (let y = cy * STEP; y < (cy + 1) * STEP; y += 2) {
        for (let x = cx * STEP; x < (cx + 1) * STEP; x += 2) {
          const i = (y * width + x) * 4;
          const max = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
          if (max > 110 && max - Math.min(rgba[i], rgba[i + 1], rgba[i + 2]) < 55) light++;
        }
      }
      // Half is enough: printed text and pictures would otherwise break a page into pieces.
      paper[cy * cols + cx] = light >= (STEP / 2) ** 2 * 0.5 ? 1 : 0;
    }
  }
  // Shrink first, to cut thin links to other light things (a lace cloth, a wall).
  for (let n = 0; n < SHRINK; n++) {
    const next = new Uint8Array(paper.length);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = y * cols + x;
        next[c] = paper[c] && (x === 0 || paper[c - 1]) && (x === cols - 1 || paper[c + 1])
          && (y === 0 || paper[c - cols]) && (y === rows - 1 || paper[c + cols]) ? 1 : 0;
      }
    }
    paper = next;
  }

  let best: number[] = [];
  const seen = new Uint8Array(paper.length);
  for (let start = 0; start < paper.length; start++) {
    if (!paper[start] || seen[start]) continue;
    const group = [start];
    seen[start] = 1;
    for (let n = 0; n < group.length; n++) {
      const c = group[n], x = c % cols;
      for (const next of [x > 0 ? c - 1 : -1, x < cols - 1 ? c + 1 : -1, c - cols, c + cols]) {
        if (next >= 0 && next < paper.length && paper[next] && !seen[next]) { seen[next] = 1; group.push(next); }
      }
    }
    if (group.length > best.length) best = group;
  }
  if (best.length < cols * rows * 0.15) return null;

  // The corners are the cells furthest towards each diagonal, grown back by the shrink.
  const points = best.map((c) => ({ x: (c % cols + 0.5) * STEP, y: (Math.floor(c / cols) + 0.5) * STEP }));
  const furthest = (dx: number, dy: number) => {
    const p = points.reduce((a, b) => (b.x * dx + b.y * dy > a.x * dx + a.y * dy ? b : a));
    const grow = (SHRINK + 0.5) * STEP;
    return { x: Math.min(width, Math.max(0, p.x + dx * grow)), y: Math.min(height, Math.max(0, p.y + dy * grow)) };
  };
  return [furthest(-1, -1), furthest(1, -1), furthest(1, 1), furthest(-1, 1)];
}

// Perspective correction: maps the four corners onto a rectangle.
export function flatten(rgba: Uint8ClampedArray, width: number, height: number, quad: Quad) {
  const [p0, p1, p2, p3] = quad;
  const length = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
  const w = Math.max(1, Math.round(Math.max(length(p0, p1), length(p3, p2))));
  const h = Math.max(1, Math.round(Math.max(length(p0, p3), length(p1, p2))));

  // Unit square to quadrilateral (Heckbert's projective mapping).
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
  const det = dx1 * dy2 - dx2 * dy1 || 1;
  const g = (dx3 * dy2 - dx2 * dy3) / det, k = (dx1 * dy3 - dx3 * dy1) / det;
  const a = p1.x - p0.x + g * p1.x, b = p3.x - p0.x + k * p3.x;
  const d = p1.y - p0.y + g * p1.y, e = p3.y - p0.y + k * p3.y;

  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w, z = g * u + k * v + 1;
      const sx = Math.min(width - 1.001, Math.max(0, (a * u + b * v + p0.x) / z));
      const sy = Math.min(height - 1.001, Math.max(0, (d * u + e * v + p0.y) / z));
      const x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0;
      const i = (y0 * width + x0) * 4, j = i + width * 4, o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        out[o + c] = (rgba[i + c] * (1 - fx) + rgba[i + 4 + c] * fx) * (1 - fy) + (rgba[j + c] * (1 - fx) + rgba[j + 4 + c] * fx) * fy;
      }
      out[o + 3] = 255;
    }
  }
  return { data: out, width: w, height: h };
}
