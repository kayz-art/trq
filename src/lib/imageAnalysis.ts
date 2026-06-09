import type { ImageAnalysis } from "./types";

export function analyzeImage(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): ImageAnalysis {
  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;
  const n = width * height;

  const brightness = new Float32Array(n);
  const edges = new Float32Array(n);
  const flowX = new Float32Array(n);
  const flowY = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    brightness[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const tl = brightness[i - width - 1];
      const tc = brightness[i - width];
      const tr = brightness[i - width + 1];
      const ml = brightness[i - 1];
      const mr = brightness[i + 1];
      const bl = brightness[i + width - 1];
      const bc = brightness[i + width];
      const br = brightness[i + width + 1];

      const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.sqrt(gx * gx + gy * gy);
      edges[i] = Math.min(1, mag / 3);

      if (mag > 0.01) {
        flowX[i] = -gy / mag;
        flowY[i] = gx / mag;
      }
    }
  }

  return {
    width,
    height,
    brightness,
    edges,
    flowX,
    flowY,
    colors: new Uint8ClampedArray(data),
  };
}

export function sampleAt(
  analysis: ImageAnalysis,
  x: number,
  y: number
): {
  brightness: number;
  edge: number;
  flowX: number;
  flowY: number;
  r: number;
  g: number;
  b: number;
} {
  const { width, height, brightness, edges, flowX, flowY, colors } = analysis;
  const ix = Math.max(0, Math.min(width - 1, Math.floor(x)));
  const iy = Math.max(0, Math.min(height - 1, Math.floor(y)));
  const i = iy * width + ix;
  const ci = i * 4;
  return {
    brightness: brightness[i],
    edge: edges[i],
    flowX: flowX[i],
    flowY: flowY[i],
    r: colors[ci],
    g: colors[ci + 1],
    b: colors[ci + 2],
  };
}

export function getMaskValue(
  mask: ImageData | null,
  x: number,
  y: number
): number {
  if (!mask) return 0;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= mask.width || iy >= mask.height) return 0;
  const i = (iy * mask.width + ix) * 4;
  return mask.data[i] / 255;
}

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function createScaledCanvas(
  image: HTMLImageElement,
  maxDim: number
): { canvas: HTMLCanvasElement; scale: number } {
  const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
  const w = Math.round(image.width * scale);
  const h = Math.round(image.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0, w, h);
  return { canvas, scale };
}
