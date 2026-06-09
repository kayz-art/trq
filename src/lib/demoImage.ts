/** 生成内置演示图，便于开箱即见效果 */
export function loadDemoImage(): Promise<HTMLImageElement> {
  const w = 900;
  const h = 1200;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#0d1117");
  bg.addColorStop(0.5, "#1a2332");
  bg.addColorStop(1, "#0a0e14");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.38, 0, w * 0.5, h * 0.38, w * 0.45);
  glow.addColorStop(0, "rgba(139,157,195,0.35)");
  glow.addColorStop(0.5, "rgba(90,106,138,0.12)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.42);
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.18, h * 0.22, 0, 0, Math.PI * 2);
  const skin = ctx.createRadialGradient(-20, -30, 10, 0, 0, w * 0.2);
  skin.addColorStop(0, "#d4c4b8");
  skin.addColorStop(0.6, "#a89888");
  skin.addColorStop(1, "#6a5a4a");
  ctx.fillStyle = skin;
  ctx.fill();

  ctx.fillStyle = "#1a1520";
  ctx.beginPath();
  ctx.ellipse(-w * 0.06, -h * 0.04, w * 0.05, h * 0.025, -0.1, 0, Math.PI * 2);
  ctx.ellipse(w * 0.06, -h * 0.04, w * 0.05, h * 0.025, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(60,50,45,0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.02, h * 0.02);
  ctx.quadraticCurveTo(0, h * 0.05, w * 0.02, h * 0.02);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.15;
  for (let i = 0; i < 40; i++) {
    const x = (i * 137) % w;
    const y = (i * 89) % h;
    ctx.fillStyle = `rgba(168,184,216,${0.1 + (i % 5) * 0.05})`;
    ctx.fillRect(x, y, 1, 80 + (i % 3) * 40);
  }
  ctx.restore();

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.src = canvas.toDataURL("image/png");
  });
}
