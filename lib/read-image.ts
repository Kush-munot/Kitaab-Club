// Browser-only: opening a photo, cropping its highlights and reading it with Parse.
import { Grid, bounds, detectHighlights, passageRects } from "./highlight";
import { Quad, findPage } from "./page";

const MAX_SIDE = 1600;
const BLURRY_BELOW = 60;

export async function openPhoto(file: File): Promise<{ source: HTMLCanvasElement; grid: Grid; blurry: boolean }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("This file could not be opened. Use a JPEG or PNG photo.");
  });
  const scale = MAX_SIDE / Math.max(bitmap.width, bitmap.height);
  const source = document.createElement("canvas");
  source.width = Math.round(bitmap.width * scale);
  source.height = Math.round(bitmap.height * scale);
  source.getContext("2d", { willReadFrequently: true })!.drawImage(bitmap, 0, 0, source.width, source.height);
  return { source, ...analyse(source) };
}

// Finds the highlights in an opened or cropped photo, and whether it is blurry.
export function analyse(source: HTMLCanvasElement) {
  const rgba = source.getContext("2d")!.getImageData(0, 0, source.width, source.height).data;
  return { grid: detectHighlights(rgba, source.width, source.height), blurry: sharpness(rgba, source.width, source.height) < BLURRY_BELOW };
}

// The page's corners, and whether there is enough background around it to be worth cropping.
export function pageCorners(source: HTMLCanvasElement): { corners: Quad; worthCropping: boolean } {
  const { width: w, height: h } = source;
  const found = findPage(source.getContext("2d")!.getImageData(0, 0, w, h).data, w, h);
  if (!found) return { corners: [{ x: w * 0.08, y: h * 0.08 }, { x: w * 0.92, y: h * 0.08 }, { x: w * 0.92, y: h * 0.92 }, { x: w * 0.08, y: h * 0.92 }], worthCropping: false };
  const area = Math.abs(found.reduce((sum, p, i) => sum + p.x * found[(i + 1) % 4].y - found[(i + 1) % 4].x * p.y, 0)) / 2;
  return { corners: found, worthCropping: area < w * h * 0.92 };
}

// Variance of the Laplacian: sharp print has strong edges, a blurred photo does not.
export function sharpness(rgba: Uint8ClampedArray, width: number, height: number) {
  const green = (x: number, y: number) => rgba[(y * width + x) * 4 + 1];
  let n = 0, sum = 0, squares = 0;
  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const l = 4 * green(x, y) - green(x - 1, y) - green(x + 1, y) - green(x, y - 1) - green(x, y + 1);
      n++; sum += l; squares += l * l;
    }
  }
  return squares / n - (sum / n) ** 2;
}

export function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.92));
}

// Only the marked parts leave the device: a white page with those pieces copied in.
export function cropHighlights(source: HTMLCanvasElement, grid: Grid) {
  const groups = passageRects(grid);
  const gap = 40, pad = 24;
  const boxes = groups.map(bounds);
  const out = document.createElement("canvas");
  out.width = Math.max(...boxes.map((b) => b.w)) + pad * 2;
  out.height = boxes.reduce((h, b) => h + b.h + gap, pad * 2 - gap);
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, out.width, out.height);
  let top = pad;
  groups.forEach((rects, i) => {
    const box = boxes[i];
    for (const r of rects) ctx.drawImage(source, r.x, r.y, r.w, r.h, pad + r.x - box.x, top + r.y - box.y, r.w, r.h);
    top += box.h + gap;
  });
  return toJpeg(out);
}

export async function readImage(image: Blob, language: string): Promise<string> {
  const form = new FormData();
  form.set("file", image, "page.jpg");
  form.set("language", language);
  const submitted = await (await fetch("/api/parse", { method: "POST", body: form })).json();
  if (submitted.error) throw new Error(submitted.error);
  for (let tries = 0; tries < 45; tries++) {
    await new Promise((r) => setTimeout(r, 2000));
    const state = await (await fetch(`/api/parse/${submitted.jobId}`)).json();
    if (state.error) throw new Error(state.error);
    if (state.done) return state.text;
  }
  throw new Error("This is taking too long. Try again.");
}
