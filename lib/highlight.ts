// Highlight detection on a coarse grid of cells. Auto-detection and finger strokes
// both write into the same mask, so one crop routine serves both.
export const CELL = 4;

export type Grid = { cols: number; rows: number; mask: Uint8Array };
export type Rect = { x: number; y: number; w: number; h: number };

export function detectHighlights(rgba: Uint8ClampedArray, width: number, height: number): Grid {
  const cols = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);
  const hit = new Uint16Array(cols * rows);
  const total = new Uint16Array(cols * rows);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const max = Math.max(r, g, b);
      const c = Math.floor(y / CELL) * cols + Math.floor(x / CELL);
      total[c]++;
      // Marker ink is bright and strongly coloured. Cream or yellowed paper is not.
      if (max > 140 && max - Math.min(r, g, b) > 70) hit[c]++;
    }
  }
  const mask = new Uint8Array(cols * rows);
  for (let c = 0; c < mask.length; c++) mask[c] = hit[c] / total[c] > 0.3 ? 1 : 0;
  const grid = { cols, rows, mask };
  // Drop specks (coloured dust, a red page number) and coloured things that are not
  // marker ink on a page, such as a tablecloth or fingers.
  for (const group of components(grid)) {
    if (group.length < 20 || !looksLikeMarker(group, cols, rgba, width, height)) for (const c of group) mask[c] = 0;
  }
  return grid;
}

// A marked passage is wider than it is tall and has plain paper around it.
function looksLikeMarker(group: number[], cols: number, rgba: Uint8ClampedArray, width: number, height: number) {
  let x0 = Infinity, y0 = Infinity, x1 = 0, y1 = 0;
  for (const c of group) {
    const x = (c % cols) * CELL, y = Math.floor(c / cols) * CELL;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y);
    x1 = Math.max(x1, x + CELL); y1 = Math.max(y1, y + CELL);
  }
  if (x1 - x0 <= y1 - y0) return false;
  const margin = 40;
  let around = 0, paper = 0;
  for (let y = Math.max(0, y0 - margin); y < Math.min(height, y1 + margin); y += 2) {
    for (let x = Math.max(0, x0 - margin); x < Math.min(width, x1 + margin); x += 2) {
      if (x >= x0 && x < x1 && y >= y0 && y < y1) continue;
      const i = (y * width + x) * 4;
      const max = Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
      around++;
      // Light and nearly colourless, allowing for shadow.
      if (max > 110 && max - Math.min(rgba[i], rgba[i + 1], rgba[i + 2]) < 45) paper++;
    }
  }
  return around === 0 || paper / around > 0.6;
}

// Connected groups of marked cells, bridging small gaps left by dark letters.
export function components({ cols, rows, mask }: Grid): number[][] {
  const seen = new Uint8Array(mask.length);
  const groups: number[][] = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    const group = [start];
    seen[start] = 1;
    for (let n = 0; n < group.length; n++) {
      const x = group[n] % cols, y = Math.floor(group[n] / cols);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const next = ny * cols + nx;
          if (mask[next] && !seen[next]) { seen[next] = 1; group.push(next); }
        }
      }
    }
    groups.push(group);
  }
  return groups;
}

export function paint(grid: Grid, px: number, py: number, radius: number, value: 0 | 1) {
  // r stays fractional so small changes to the brush size take effect.
  const r = radius / CELL, reach = Math.floor(r);
  const cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
  for (let y = cy - reach; y <= cy + reach; y++) {
    for (let x = cx - reach; x <= cx + reach; x++) {
      if (x < 0 || y < 0 || x >= grid.cols || y >= grid.rows) continue;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) grid.mask[y * grid.cols + x] = value;
    }
  }
}

// For each passage (top to bottom), one rectangle per cell row, so that unmarked
// words on the first and last line stay out of the crop.
export function passageRects(grid: Grid): Rect[][] {
  return components(grid)
    .map((group) => {
      const byRow = new Map<number, [number, number]>();
      for (const c of group) {
        const x = c % grid.cols, y = Math.floor(c / grid.cols);
        const span = byRow.get(y);
        if (span) { span[0] = Math.min(span[0], x); span[1] = Math.max(span[1], x); }
        else byRow.set(y, [x, x]);
      }
      return [...byRow.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([y, [a, b]]) => {
          // Highlighter strokes often stop short of the last letter, so pad the sides.
          const left = Math.max(0, a - 1), right = Math.min(grid.cols - 1, b + 4);
          return { x: left * CELL, y: y * CELL, w: (right - left + 1) * CELL, h: CELL };
        });
    })
    .sort((a, b) => a[0].y - b[0].y);
}

export function bounds(rects: Rect[]): Rect {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x, y,
    w: Math.max(...rects.map((r) => r.x + r.w)) - x,
    h: Math.max(...rects.map((r) => r.y + r.h)) - y,
  };
}
