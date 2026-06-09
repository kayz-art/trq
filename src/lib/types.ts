export interface EffectParams {
  textDensity: number;
  textSizeMin: number;
  textSizeMax: number;
  textOpacity: number;
  glowIntensity: number;
  particleIntensity: number;
  asciiLevel: number;
  backgroundRetention: number;
  colorFollow: number;
}

export const DEFAULT_PARAMS: EffectParams = {
  textDensity: 0.65,
  textSizeMin: 8,
  textSizeMax: 22,
  textOpacity: 0.75,
  glowIntensity: 0.45,
  particleIntensity: 0.55,
  asciiLevel: 0.35,
  backgroundRetention: 0.55,
  colorFollow: 0.8,
};

export type MaskTool = "brush" | "lasso" | "eraser";

export interface ImageAnalysis {
  width: number;
  height: number;
  brightness: Float32Array;
  edges: Float32Array;
  flowX: Float32Array;
  flowY: Float32Array;
  colors: Uint8ClampedArray;
}

export interface TextGlyph {
  char: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  opacity: number;
  color: string;
  glow: number;
  isAscii: boolean;
  driftX: number;
  driftY: number;
  layer: "text" | "particle" | "glitch";
}

export interface RenderContext {
  image: HTMLImageElement;
  analysis: ImageAnalysis;
  mask: ImageData | null;
  text: string;
  params: EffectParams;
  seed: number;
  previewScale: number;
}
