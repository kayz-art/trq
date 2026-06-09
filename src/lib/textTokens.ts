const ASCII_CHARS = [
  "·", "░", "▒", "▓", "█", "╱", "╲", "│", "─", "┼",
  "◦", "○", "●", "□", "■", "△", "▲", "◇", "◆", "※",
  "0", "1", "/", "\\", "|", "_", ".", ":", ";", "=",
];

export function tokenizeChinese(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return ["现", "实", "重", "写", "侵", "蚀", "流", "动"];

  const tokens: string[] = [];
  const sentences = trimmed.split(/[。！？；\n]+/).filter(Boolean);

  for (const sentence of sentences) {
    const phrases = sentence.match(/[\u4e00-\u9fff]{2,4}|[\u4e00-\u9fff]/g) || [];
    for (const p of phrases) {
      if (p.length >= 3) {
        tokens.push(p);
        for (const c of p) tokens.push(c);
      } else if (p.length === 2) {
        tokens.push(p);
        tokens.push(p[0], p[1]);
      } else {
        tokens.push(p);
      }
    }
  }

  if (tokens.length < 8) {
    const chars = [...trimmed.replace(/\s/g, "")];
    return [...tokens, ...chars, ...chars];
  }
  return tokens;
}

export function toAsciiChar(rng: () => number, level: number): string {
  if (level < 0.15) return "";
  const idx = Math.floor(rng() * ASCII_CHARS.length * Math.min(1, level * 1.5));
  return ASCII_CHARS[Math.min(idx, ASCII_CHARS.length - 1)];
}

export function colorFromSample(
  r: number,
  g: number,
  b: number,
  follow: number,
  rng: () => number,
  brightness: number
): string {
  const shift = (rng() - 0.5) * 30 * (1 - follow);
  const cool = brightness < 0.4 ? 15 : -5;
  const nr = Math.round(Math.min(255, Math.max(0, r + shift + cool * 0.3)));
  const ng = Math.round(Math.min(255, Math.max(0, g + shift * 0.5)));
  const nb = Math.round(Math.min(255, Math.max(0, b + shift - cool * 0.5)));
  const blend = follow;
  const base = 200;
  const fr = Math.round(nr * blend + base * (1 - blend));
  const fg = Math.round(ng * blend + base * (1 - blend));
  const fb = Math.round(nb * blend + base * (1 - blend));
  return `rgb(${fr},${fg},${fb})`;
}
