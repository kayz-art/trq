"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CanvasEditor } from "@/components/CanvasEditor";
import { SliderControl } from "@/components/SliderControl";
import { exportHighRes } from "@/lib/renderer";
import { loadImageFromFile } from "@/lib/imageAnalysis";
import { loadDemoImage } from "@/lib/demoImage";
import { DEFAULT_PARAMS, type EffectParams, type MaskTool } from "@/lib/types";

const DEFAULT_TEXT =
  "现实在此停顿，文字开始渗透。光影被拆解成粒子，记忆在流动中重写。";

export default function Home() {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [text, setText] = useState(DEFAULT_TEXT);
  const [params, setParams] = useState<EffectParams>(DEFAULT_PARAMS);
  const [tool, setTool] = useState<MaskTool>("brush");
  const [brushSize, setBrushSize] = useState(28);
  const [seed, setSeed] = useState(42);
  const [renderTick, setRenderTick] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState("等待上传图片");
  const getMaskRef = useRef<() => ImageData | null>(() => null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDemoImage().then((img) => {
      setImage(img);
      setStatus("已加载演示图 · 可上传自己的图片替换");
      setRenderTick((t) => t + 1);
    });
  }, []);

  const updateParam = useCallback(
    <K extends keyof EffectParams>(key: K, value: EffectParams[K]) => {
      setParams((p) => ({ ...p, [key]: value }));
      setRenderTick((t) => t + 1);
      setStatus("实时预览已更新");
    },
    []
  );

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const img = await loadImageFromFile(file);
      setImage(img);
      setStatus(`已加载 ${file.name} · ${img.width}×${img.height}`);
      setRenderTick((t) => t + 1);
    } catch {
      setStatus("图片加载失败");
    }
  };

  const handleExport = async () => {
    if (!image) return;
    setExporting(true);
    setStatus("正在导出高分辨率 PNG…");
    try {
      const blob = await exportHighRes(
        image,
        getMaskRef.current(),
        text,
        params,
        seed,
        4096
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `type-reality-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus("导出完成 · PNG 高分辨率");
    } catch {
      setStatus("导出失败");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <header className="border-b border-surface-border px-6 py-5">
        <div className="max-w-[1600px] mx-auto flex items-baseline justify-between gap-4">
          <div>
            <h1 className="text-lg font-medium tracking-wide text-zinc-100">
              TypeReality
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              现实 × 中文文字 ASCII 侵入 · 静态画面中的流动感
            </p>
          </div>
          <p className="text-xs text-zinc-600 hidden sm:block max-w-md text-right">
            上传一张图片，输入一段中文，让现实开始被文字重写。
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-[1600px] mx-auto w-full p-4 grid grid-cols-1 lg:grid-cols-[260px_1fr_240px] gap-4 min-h-0">
        {/* Left panel */}
        <aside className="panel-scroll space-y-5 overflow-y-auto rounded-xl border border-surface-border bg-surface-raised p-4">
          <section className="space-y-3">
            <h2 className="text-[10px] uppercase tracking-widest text-zinc-600">
              素材
            </h2>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUpload}
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full py-2.5 text-xs rounded-lg border border-surface-border text-zinc-400 hover:border-accent/50 hover:text-accent-glow transition-colors"
            >
              上传图片
            </button>
            {image && (
              <p className="text-[10px] text-zinc-600 font-mono">
                {image.width} × {image.height}
              </p>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-[10px] uppercase tracking-widest text-zinc-600">
              中文文本
            </h2>
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setRenderTick((t) => t + 1);
              }}
              rows={6}
              className="w-full resize-none rounded-lg border border-surface-border bg-surface px-3 py-2 text-xs text-zinc-300 leading-relaxed placeholder:text-zinc-700"
              placeholder="输入要侵入画面的中文…"
            />
          </section>

          <section className="space-y-3">
            <h2 className="text-[10px] uppercase tracking-widest text-zinc-600">
              文字
            </h2>
            <SliderControl
              label="文字密度"
              value={params.textDensity}
              min={0.1}
              max={1}
              onChange={(v) => updateParam("textDensity", v)}
            />
            <SliderControl
              label="字号下限"
              value={params.textSizeMin}
              min={4}
              max={20}
              step={1}
              onChange={(v) => updateParam("textSizeMin", v)}
            />
            <SliderControl
              label="字号上限"
              value={params.textSizeMax}
              min={10}
              max={48}
              step={1}
              onChange={(v) => updateParam("textSizeMax", v)}
            />
            <SliderControl
              label="文字透明度"
              value={params.textOpacity}
              min={0.1}
              max={1}
              onChange={(v) => updateParam("textOpacity", v)}
            />
          </section>
        </aside>

        {/* Center canvas */}
        <section className="min-h-[520px] flex flex-col">
          <CanvasEditor
            image={image}
            text={text}
            params={params}
            seed={seed}
            tool={tool}
            brushSize={brushSize}
            onToolChange={setTool}
            onBrushSizeChange={setBrushSize}
            getMaskRef={getMaskRef}
            renderTick={renderTick}
          />
        </section>

        {/* Right panel */}
        <aside className="panel-scroll space-y-5 overflow-y-auto rounded-xl border border-surface-border bg-surface-raised p-4">
          <section className="space-y-3">
            <h2 className="text-[10px] uppercase tracking-widest text-zinc-600">
              效果
            </h2>
            <SliderControl
              label="发光强度"
              value={params.glowIntensity}
              min={0}
              max={1}
              onChange={(v) => updateParam("glowIntensity", v)}
              hint="克制发光，避免霓虹感"
            />
            <SliderControl
              label="粒子感"
              value={params.particleIntensity}
              min={0}
              max={1}
              onChange={(v) => updateParam("particleIntensity", v)}
            />
            <SliderControl
              label="ASCII 化程度"
              value={params.asciiLevel}
              min={0}
              max={1}
              onChange={(v) => updateParam("asciiLevel", v)}
            />
            <SliderControl
              label="背景保留"
              value={params.backgroundRetention}
              min={0}
              max={1}
              onChange={(v) => updateParam("backgroundRetention", v)}
              hint="越高越保留原图质感"
            />
            <SliderControl
              label="色彩跟随"
              value={params.colorFollow}
              min={0}
              max={1}
              onChange={(v) => updateParam("colorFollow", v)}
              hint="文字颜色从原图采样"
            />
          </section>

          <section className="pt-2 border-t border-surface-border space-y-3">
            <button
              onClick={() => {
                setSeed(Math.floor(Math.random() * 100000));
                setRenderTick((t) => t + 1);
                setStatus("已重新生成文字布局");
              }}
              className="w-full py-2 text-xs rounded-lg border border-surface-border text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              重新排布文字
            </button>
            <button
              onClick={handleExport}
              disabled={!image || exporting}
              className="w-full py-3 text-xs font-medium rounded-lg bg-accent/20 border border-accent/40 text-accent-glow hover:bg-accent/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {exporting ? "导出中…" : "导出 PNG"}
            </button>
            <p className="text-[10px] text-zinc-600 leading-relaxed">
              导出使用离屏高分辨率渲染，最长边最高 4096px，格式 PNG。
            </p>
          </section>
        </aside>
      </main>

      <footer className="border-t border-surface-border px-6 py-3">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between text-[10px] text-zinc-600">
          <span>{status}</span>
          <span>预览分辨率自适应 · 导出 PNG 无损</span>
        </div>
      </footer>
    </div>
  );
}
