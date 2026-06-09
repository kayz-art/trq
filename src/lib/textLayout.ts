import { createRng, pick } from "./seed";
import { sampleAt, getMaskValue } from "./imageAnalysis";
import { tokenizeChinese, toAsciiChar, colorFromSample } from "./textTokens";
import type { EffectParams, ImageAnalysis, TextGlyph } from "./types";

interface LayoutInput {
  analysis: ImageAnalysis;
  mask: ImageData | null;
  text: string;
  params: EffectParams;
  seed: number;
}

export function generateGlyphs(input: LayoutInput): TextGlyph[] {
  const { analysis, mask, text, params, seed } = input;
  const { width, height } = analysis;
  const rng = createRng(seed);
  const tokens = tokenizeChinese(text);
  const glyphs: TextGlyph[] = [];

  const cellSize = Math.max(6, Math.round(18 - params.textDensity * 10));
  const cols = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);

  let tokenIdx = 0;
  const nextChar = () => {
    const t = tokens[tokenIdx % tokens.length];
    tokenIdx++;
    return t;
  };

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = col * cellSize + cellSize * 0.5 + (rng() - 0.5) * cellSize * 0.6;
      const cy = row * cellSize + cellSize * 0.5 + (rng() - 0.5) * cellSize * 0.6;

      const sample = sampleAt(analysis, cx, cy);
      const maskVal = getMaskValue(mask, cx, cy);
      const isSubject = maskVal > 0.5;

      const darkBoost = 1 - sample.brightness;
      const edgeBoost = sample.edge;
      const outsideBoost = isSubject ? 0.35 : 1;

      const densityThreshold =
        params.textDensity *
        outsideBoost *
        (0.25 + darkBoost * 0.55 + edgeBoost * 0.35);

      if (rng() > densityThreshold) continue;

      if (isSubject && rng() > 0.45 + params.backgroundRetention * 0.4) continue;

      const useAscii = rng() < params.asciiLevel * (isSubject ? 0.4 : 1.2);
      let char = nextChar();
      if (useAscii) {
        const ascii = toAsciiChar(rng, params.asciiLevel);
        if (ascii) char = ascii;
      } else if (char.length > 1 && rng() < 0.4) {
        char = char[Math.floor(rng() * char.length)];
      }

      const sizeRange = params.textSizeMax - params.textSizeMin;
      const size =
        params.textSizeMin +
        sizeRange *
          (0.3 + darkBoost * 0.4 + (rng() - 0.5) * 0.3) *
          (isSubject ? 0.75 : 1);

      const flowMag = 8 + params.particleIntensity * 14;
      const driftX = sample.flowX * flowMag * (0.5 + rng() * 0.5);
      const driftY = sample.flowY * flowMag * (0.5 + rng() * 0.5);

      const edgeAngle = Math.atan2(sample.flowY, sample.flowX);
      const rotation =
        edgeAngle * 0.35 +
        (rng() - 0.5) * 0.6 +
        (sample.edge > 0.3 ? (rng() - 0.5) * 0.4 : 0);

      const distFromCenter =
        Math.hypot(cx - width / 2, cy - height / 2) /
        Math.hypot(width / 2, height / 2);
      const fadeEdge = 1 - Math.pow(distFromCenter, 1.8) * 0.35;
      const opacity =
        params.textOpacity *
        fadeEdge *
        (0.5 + darkBoost * 0.35 + (isSubject ? 0.25 : 0.55)) *
        (0.7 + rng() * 0.3);

      const color = colorFromSample(
        sample.r,
        sample.g,
        sample.b,
        params.colorFollow,
        rng,
        sample.brightness
      );

      glyphs.push({
        char,
        x: cx + driftX * 0.15,
        y: cy + driftY * 0.15,
        size,
        rotation,
        opacity: Math.min(1, opacity),
        color,
        glow: params.glowIntensity * (0.4 + edgeBoost * 0.6) * (isSubject ? 0.6 : 1),
        isAscii: useAscii,
        driftX,
        driftY,
        layer: "text",
      });
    }
  }

  const particleCount = Math.floor(
    width * height * 0.00008 * params.particleIntensity
  );
  for (let i = 0; i < particleCount; i++) {
    const cx = rng() * width;
    const cy = rng() * height;
    const sample = sampleAt(analysis, cx, cy);
    const maskVal = getMaskValue(mask, cx, cy);
    const nearEdge = sample.edge > 0.25 || (maskVal > 0.3 && maskVal < 0.7);

    if (!nearEdge && rng() > 0.3) continue;

    const char = pick(rng, ["·", "░", "◦", "│", "─", "※", "○", ".", pick(rng, tokens)]);
    const flowMag = 12 + params.particleIntensity * 20;

    glyphs.push({
      char,
      x: cx,
      y: cy,
      size: params.textSizeMin * (0.4 + rng() * 0.6),
      rotation: (rng() - 0.5) * 1.2,
      opacity: params.textOpacity * 0.35 * (0.5 + rng() * 0.5),
      color: colorFromSample(sample.r, sample.g, sample.b, params.colorFollow, rng, sample.brightness),
      glow: params.glowIntensity * 0.3,
      isAscii: true,
      driftX: sample.flowX * flowMag,
      driftY: sample.flowY * flowMag,
      layer: "particle",
    });
  }

  const glitchCount = Math.floor(3 + params.asciiLevel * 8 + params.particleIntensity * 5);
  for (let i = 0; i < glitchCount; i++) {
    const cx = rng() * width;
    const cy = rng() * height;
    const sample = sampleAt(analysis, cx, cy);
    if (sample.edge < 0.2 && rng() > 0.15) continue;

    glyphs.push({
      char: pick(rng, ["╱", "╲", "│", "░", "▓", "/", "\\"]),
      x: cx,
      y: cy,
      size: params.textSizeMin * (0.5 + rng()),
      rotation: (rng() - 0.5) * 0.3,
      opacity: 0.15 + rng() * 0.25,
      color: colorFromSample(sample.r, sample.g, sample.b, params.colorFollow * 0.7, rng, sample.brightness),
      glow: 0,
      isAscii: true,
      driftX: (rng() - 0.5) * 6,
      driftY: 0,
      layer: "glitch",
    });
  }

  return glyphs;
}
