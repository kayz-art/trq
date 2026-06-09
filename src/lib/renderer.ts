import { analyzeImage, getMaskValue } from "./imageAnalysis";
import { generateGlyphs } from "./textLayout";
import type { EffectParams, TextGlyph } from "./types";

export interface RenderOptions {
  image: HTMLImageElement;
  mask: ImageData | null;
  text: string;
  params: EffectParams;
  seed?: number;
  width: number;
  height: number;
}

function drawBaseLayer(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  mask: ImageData | null,
  analysis: ReturnType<typeof analyzeImage>,
  params: EffectParams,
  w: number,
  h: number
) {
  ctx.drawImage(image, 0, 0, w, h);

  if (!mask || params.backgroundRetention >= 0.98) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const { data } = imgData;
  const retention = params.backgroundRetention;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const maskVal = getMaskValue(mask, x, y);
      const ai = y * w + x;
      const bright = analysis.brightness[ai];
      const edge = analysis.edges[ai];
      const outside = 1 - maskVal;

      const textifyAmount =
        outside * (1 - retention) * (0.6 + bright * 0.2) +
        edge * 0.15 * (1 - retention);

      if (textifyAmount < 0.02) continue;

      const desat = textifyAmount * 0.55;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;

      data[i] = r + (gray - r) * desat * 0.5;
      data[i + 1] = g + (gray - g) * desat * 0.5;
      data[i + 2] = b + (gray - b) * desat * 0.5;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function drawGlyph(
  ctx: CanvasRenderingContext2D,
  g: TextGlyph,
  globalGlow: number
) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.rotation);

  const fontFamily = g.isAscii
    ? '"SF Mono", "Menlo", "Consolas", monospace'
    : '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif';

  ctx.font = `${g.size}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (g.glow > 0 && globalGlow > 0) {
    ctx.shadowColor = g.color;
    ctx.shadowBlur = g.glow * globalGlow * 12;
  }

  if (g.layer === "particle") {
    ctx.globalAlpha = g.opacity * 0.7;
    ctx.fillStyle = g.color;
    ctx.fillText(g.char, g.driftX * 0.4, g.driftY * 0.4);

    ctx.globalAlpha = g.opacity * 0.25;
    ctx.shadowBlur = g.glow * globalGlow * 6;
    ctx.fillText(g.char, g.driftX * 0.8, g.driftY * 0.8);
  } else if (g.layer === "glitch") {
    ctx.globalAlpha = g.opacity;
    ctx.fillStyle = g.color;
    ctx.fillText(g.char, g.driftX, 0);
    ctx.globalAlpha = g.opacity * 0.4;
    ctx.fillStyle = `rgba(180,200,220,0.5)`;
    ctx.fillText(g.char, g.driftX + 1.5, 0.5);
  } else {
    const trails = 3;
    for (let t = trails; t >= 0; t--) {
      const f = t / trails;
      ctx.globalAlpha = g.opacity * (0.15 + f * 0.85) * (t === 0 ? 1 : 0.35);
      ctx.fillStyle = g.color;
      ctx.fillText(g.char, g.driftX * (1 - f) * 0.12, g.driftY * (1 - f) * 0.12);
    }

    if (g.glow > 0.3) {
      ctx.globalAlpha = g.opacity * 0.15;
      ctx.shadowBlur = g.glow * globalGlow * 18;
      ctx.fillText(g.char, g.driftX * 0.06, g.driftY * 0.06);
    }
  }

  ctx.restore();
}

function drawScanlines(
  ctx: CanvasRenderingContext2D,
  mask: ImageData | null,
  w: number,
  h: number,
  intensity: number
) {
  if (!mask || intensity < 0.1) return;

  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  for (let y = 0; y < h; y += 3) {
    let edgeRow = false;
    for (let x = 0; x < w; x += 4) {
      const mv = getMaskValue(mask, x, y);
      const mv2 = getMaskValue(mask, x, y + 1);
      if (Math.abs(mv - mv2) > 0.2 || (mv > 0.2 && mv < 0.8)) {
        edgeRow = true;
        break;
      }
    }
    if (!edgeRow) continue;
    ctx.globalAlpha = 0.04 * intensity;
    ctx.fillStyle = "#a8b8d8";
    ctx.fillRect(0, y, w, 1);
  }
  ctx.restore();
}

function drawRippleDistortion(
  ctx: CanvasRenderingContext2D,
  analysis: ReturnType<typeof analyzeImage>,
  mask: ImageData | null,
  w: number,
  h: number,
  intensity: number
) {
  if (intensity < 0.2 || !mask) return;

  const stripH = 2;
  for (let y = 0; y < h; y += 12) {
    for (let x = 0; x < w; x += 8) {
      const mv = getMaskValue(mask, x, y);
      if (mv < 0.25 || mv > 0.75) continue;
      const ai = Math.floor(y) * w + Math.floor(x);
      if (analysis.edges[ai] < 0.2) continue;

      ctx.save();
      ctx.globalAlpha = 0.06 * intensity;
      ctx.strokeStyle = "rgba(168,184,216,0.6)";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 20, y + Math.sin(x * 0.1) * 3);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function renderEffect(
  canvas: HTMLCanvasElement,
  options: RenderOptions
): void {
  const { image, mask, text, params, width, height } = options;
  const seed = options.seed ?? 42;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  const analysis = analyzeImage(
    (() => {
      const tmp = document.createElement("canvas");
      tmp.width = width;
      tmp.height = height;
      const tctx = tmp.getContext("2d")!;
      tctx.drawImage(image, 0, 0, width, height);
      return tctx;
    })(),
    width,
    height
  );

  drawBaseLayer(ctx, image, mask, analysis, params, width, height);

  const glyphs = generateGlyphs({ analysis, mask, text, params, seed });

  const textGlyphs = glyphs.filter((g) => g.layer === "text");
  const particleGlyphs = glyphs.filter((g) => g.layer === "particle");
  const glitchGlyphs = glyphs.filter((g) => g.layer === "glitch");

  ctx.save();
  ctx.globalCompositeOperation = "source-over";

  for (const g of textGlyphs) {
    drawGlyph(ctx, g, params.glowIntensity);
  }

  ctx.globalCompositeOperation = "lighter";
  for (const g of particleGlyphs) {
    drawGlyph(ctx, g, params.glowIntensity);
  }
  ctx.globalCompositeOperation = "source-over";

  for (const g of glitchGlyphs) {
    drawGlyph(ctx, g, 0);
  }

  ctx.restore();

  drawScanlines(ctx, mask, width, height, params.particleIntensity);
  drawRippleDistortion(ctx, analysis, mask, width, height, params.particleIntensity);

  if (params.glowIntensity > 0.2) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = params.glowIntensity * 0.08;
    ctx.filter = `blur(${4 + params.glowIntensity * 6}px)`;
    ctx.drawImage(canvas, 0, 0);
    ctx.filter = "none";
    ctx.restore();
  }
}

export function exportHighRes(
  image: HTMLImageElement,
  mask: ImageData | null,
  text: string,
  params: EffectParams,
  seed: number,
  maxDim = 4096
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
    const w = Math.round(image.width * scale);
    const h = Math.round(image.height * scale);

    let scaledMask: ImageData | null = null;
    if (mask) {
      const mc = document.createElement("canvas");
      mc.width = mask.width;
      mc.height = mask.height;
      mc.getContext("2d")!.putImageData(mask, 0, 0);

      const sm = document.createElement("canvas");
      sm.width = w;
      sm.height = h;
      const smCtx = sm.getContext("2d")!;
      smCtx.drawImage(mc, 0, 0, w, h);
      scaledMask = smCtx.getImageData(0, 0, w, h);
    }

    const canvas = document.createElement("canvas");
    renderEffect(canvas, {
      image,
      mask: scaledMask,
      text,
      params,
      seed,
      width: w,
      height: h,
    });

    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      "image/png",
      1
    );
  });
}
