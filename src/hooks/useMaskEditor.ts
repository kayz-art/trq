"use client";

import { useCallback, useRef, useState } from "react";
import type { MaskTool } from "@/lib/types";

interface Point {
  x: number;
  y: number;
}

export function useMaskEditor(
  width: number,
  height: number,
  tool: MaskTool,
  brushSize: number
) {
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const lassoPointsRef = useRef<Point[]>([]);
  const [lassoPreview, setLassoPreview] = useState<Point[]>([]);

  const ensureMask = useCallback(() => {
    if (!maskCanvasRef.current) {
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      maskCanvasRef.current = c;
    } else if (
      maskCanvasRef.current.width !== width ||
      maskCanvasRef.current.height !== height
    ) {
      const old = maskCanvasRef.current;
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(old, 0, 0, width, height);
      maskCanvasRef.current = c;
    }
    return maskCanvasRef.current;
  }, [width, height]);

  const getMaskData = useCallback((): ImageData | null => {
    const canvas = maskCanvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext("2d")!;
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }, []);

  const clearMask = useCallback(() => {
    const canvas = ensureMask();
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, width, height);
  }, [ensureMask, width, height]);

  const paint = useCallback(
    (x: number, y: number, erase: boolean) => {
      const canvas = ensureMask();
      const ctx = canvas.getContext("2d")!;
      ctx.save();
      ctx.globalCompositeOperation = erase ? "destination-out" : "source-over";
      const grad = ctx.createRadialGradient(x, y, 0, x, y, brushSize / 2);
      if (erase) {
        grad.addColorStop(0, "rgba(0,0,0,1)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
      } else {
        grad.addColorStop(0, "rgba(255,255,255,0.95)");
        grad.addColorStop(0.6, "rgba(255,255,255,0.5)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    [ensureMask, brushSize]
  );

  const fillLasso = useCallback(
    (points: Point[]) => {
      if (points.length < 3) return;
      const canvas = ensureMask();
      const ctx = canvas.getContext("2d")!;
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    [ensureMask]
  );

  const startDraw = useCallback(
    (x: number, y: number) => {
      setIsDrawing(true);
      if (tool === "lasso") {
        lassoPointsRef.current = [{ x, y }];
        setLassoPreview([{ x, y }]);
      } else {
        paint(x, y, tool === "eraser");
      }
    },
    [tool, paint]
  );

  const continueDraw = useCallback(
    (x: number, y: number) => {
      if (!isDrawing) return;
      if (tool === "lasso") {
        const pts = lassoPointsRef.current;
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(x - last.x, y - last.y) > 3) {
          pts.push({ x, y });
          setLassoPreview([...pts]);
        }
      } else {
        paint(x, y, tool === "eraser");
      }
    },
    [isDrawing, tool, paint]
  );

  const endDraw = useCallback(() => {
    if (tool === "lasso" && lassoPointsRef.current.length >= 3) {
      fillLasso(lassoPointsRef.current);
    }
    lassoPointsRef.current = [];
    setLassoPreview([]);
    setIsDrawing(false);
  }, [tool, fillLasso]);

  const drawMaskOverlay = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const canvas = maskCanvasRef.current;
      if (canvas) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = "#8b9dc3";
        const maskCtx = canvas.getContext("2d")!;
        const data = maskCtx.getImageData(0, 0, width, height);
        for (let y = 0; y < height; y += 2) {
          for (let x = 0; x < width; x += 2) {
            const i = (y * width + x) * 4;
            if (data.data[i] > 30) {
              ctx.fillRect(x, y, 2, 2);
            }
          }
        }
        ctx.restore();
      }

      if (lassoPreview.length > 1) {
        ctx.save();
        ctx.strokeStyle = "rgba(168,184,216,0.8)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(lassoPreview[0].x, lassoPreview[0].y);
        for (let i = 1; i < lassoPreview.length; i++) {
          ctx.lineTo(lassoPreview[i].x, lassoPreview[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }
    },
    [width, height, lassoPreview]
  );

  return {
    isDrawing,
    startDraw,
    continueDraw,
    endDraw,
    getMaskData,
    clearMask,
    drawMaskOverlay,
    ensureMask,
  };
}
