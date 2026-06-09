"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { renderEffect } from "@/lib/renderer";
import { createScaledCanvas } from "@/lib/imageAnalysis";
import type { EffectParams, MaskTool } from "@/lib/types";
import { useMaskEditor } from "@/hooks/useMaskEditor";

interface CanvasEditorProps {
  image: HTMLImageElement | null;
  text: string;
  params: EffectParams;
  seed: number;
  tool: MaskTool;
  brushSize: number;
  onToolChange: (t: MaskTool) => void;
  onBrushSizeChange: (s: number) => void;
  getMaskRef: React.MutableRefObject<() => ImageData | null>;
  renderTick: number;
}

const PREVIEW_MAX = 1200;

export function CanvasEditor({
  image,
  text,
  params,
  seed,
  tool,
  brushSize,
  onToolChange,
  onBrushSizeChange,
  getMaskRef,
  renderTick,
}: CanvasEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dims, setDims] = useState({ w: 800, h: 600 });

  const mask = useMaskEditor(dims.w, dims.h, tool, brushSize);

  useEffect(() => {
    getMaskRef.current = mask.getMaskData;
  }, [getMaskRef, mask.getMaskData]);

  useEffect(() => {
    if (!image) return;
    const { canvas } = createScaledCanvas(image, PREVIEW_MAX);
    setDims({ w: canvas.width, h: canvas.height });
    mask.ensureMask();
  }, [image, mask]);

  const render = useCallback(() => {
    if (!image || !canvasRef.current) return;
    renderEffect(canvasRef.current, {
      image,
      mask: mask.getMaskData(),
      text,
      params,
      seed,
      width: dims.w,
      height: dims.h,
    });
    const ctx = canvasRef.current.getContext("2d")!;
    mask.drawMaskOverlay(ctx);
  }, [image, text, params, seed, dims, mask, renderTick]);

  useEffect(() => {
    const id = requestAnimationFrame(render);
    return () => cancelAnimationFrame(id);
  }, [render]);

  const pointerDown = (clientX: number, clientY: number) => {
    if (!image || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    mask.startDraw(
      (clientX - rect.left) * (dims.w / rect.width),
      (clientY - rect.top) * (dims.h / rect.height)
    );
  };

  const pointerMove = (clientX: number, clientY: number) => {
    if (!image || !mask.isDrawing || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    mask.continueDraw(
      (clientX - rect.left) * (dims.w / rect.width),
      (clientY - rect.top) * (dims.h / rect.height)
    );
    render();
  };

  const pointerUp = () => {
    mask.endDraw();
    render();
  };

  if (!image) {
    return (
      <div className="flex h-full min-h-[480px] items-center justify-center rounded-xl border border-dashed border-surface-border bg-surface-raised/50">
        <div className="text-center space-y-3 px-8">
          <div className="text-4xl opacity-20">◇</div>
          <p className="text-sm text-zinc-500">上传图片后开始编辑</p>
          <p className="text-xs text-zinc-600 max-w-xs">
            在主体区域涂抹蒙版，背景将被文字侵蚀，主体保留更多真实感
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex flex-col h-full gap-3">
      <div className="flex items-center gap-2 flex-wrap">
        {(["brush", "lasso", "eraser"] as MaskTool[]).map((t) => (
          <button
            key={t}
            onClick={() => onToolChange(t)}
            className={`px-3 py-1.5 text-xs rounded-md border transition-colors ${
              tool === t
                ? "border-accent bg-accent/10 text-accent-glow"
                : "border-surface-border text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {t === "brush" ? "涂抹" : t === "lasso" ? "套索" : "擦除"}
          </button>
        ))}
        <div className="flex items-center gap-2 ml-2">
          <span className="text-[10px] text-zinc-600">笔刷</span>
          <input
            type="range"
            min={8}
            max={80}
            value={brushSize}
            onChange={(e) => onBrushSizeChange(Number(e.target.value))}
            className="w-24 h-1 accent-accent"
          />
        </div>
        <button
          onClick={() => {
            mask.clearMask();
            render();
          }}
          className="ml-auto px-3 py-1.5 text-xs rounded-md border border-surface-border text-zinc-500 hover:text-zinc-300"
        >
          清除蒙版
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center overflow-hidden rounded-xl border border-surface-border bg-black/40">
        <canvas
          ref={canvasRef}
          width={dims.w}
          height={dims.h}
          className="max-w-full max-h-[calc(100vh-280px)] object-contain cursor-crosshair"
          onMouseDown={(e) => pointerDown(e.clientX, e.clientY)}
          onMouseMove={(e) => pointerMove(e.clientX, e.clientY)}
          onMouseUp={pointerUp}
          onMouseLeave={pointerUp}
          onTouchStart={(e) => {
            e.preventDefault();
            const t = e.touches[0];
            if (t) pointerDown(t.clientX, t.clientY);
          }}
          onTouchMove={(e) => {
            e.preventDefault();
            const t = e.touches[0];
            if (t) pointerMove(t.clientX, t.clientY);
          }}
          onTouchEnd={pointerUp}
        />
      </div>
    </div>
  );
}
