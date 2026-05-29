"use client";

import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";

export type SignaturePadHandle = {
  toDataURL: () => string | null;
  toBlob: () => Promise<Blob | null>;
  clear: () => void;
  isEmpty: () => boolean;
};

type Props = {
  height?: number;
  className?: string;
};

export const SignaturePad = forwardRef<SignaturePadHandle, Props>(
  function SignaturePad({ height = 180, className = "" }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawingRef = useRef(false);
    const lastRef = useRef<{ x: number; y: number } | null>(null);
    const dirtyRef = useRef(false);
    const [empty, setEmpty] = useState(true);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      resizeCanvas(canvas, height);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      paintBackground(ctx, canvas.width, canvas.height);

      const onResize = () => {
        const data = canvas.toDataURL("image/png");
        resizeCanvas(canvas, height);
        const fresh = canvas.getContext("2d");
        if (!fresh) return;
        paintBackground(fresh, canvas.width, canvas.height);
        if (dirtyRef.current) {
          const img = new Image();
          img.onload = () => fresh.drawImage(img, 0, 0, canvas.width, canvas.height);
          img.src = data;
        }
      };
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }, [height]);

    useImperativeHandle(ref, () => ({
      toDataURL: () => {
        if (!dirtyRef.current) return null;
        const canvas = canvasRef.current;
        return canvas ? canvas.toDataURL("image/png") : null;
      },
      toBlob: () => {
        return new Promise((resolve) => {
          if (!dirtyRef.current) {
            resolve(null);
            return;
          }
          const canvas = canvasRef.current;
          if (!canvas) {
            resolve(null);
            return;
          }
          canvas.toBlob((b) => resolve(b), "image/png");
        });
      },
      clear: () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        paintBackground(ctx, canvas.width, canvas.height);
        dirtyRef.current = false;
        setEmpty(true);
      },
      isEmpty: () => !dirtyRef.current,
    }));

    function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    }

    function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      e.preventDefault();
      canvasRef.current?.setPointerCapture(e.pointerId);
      drawingRef.current = true;
      lastRef.current = getPoint(e);
    }

    function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      if (!drawingRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const point = getPoint(e);
      const last = lastRef.current ?? point;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
      lastRef.current = point;
      if (!dirtyRef.current) {
        dirtyRef.current = true;
        setEmpty(false);
      }
    }

    function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
      drawingRef.current = false;
      lastRef.current = null;
      canvasRef.current?.releasePointerCapture(e.pointerId);
    }

    return (
      <div className={className}>
        <canvas
          ref={canvasRef}
          style={{ height, touchAction: "none" }}
          className="w-full cursor-crosshair rounded-lg border border-slate-300 bg-white"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
        />
        {empty && (
          <p className="mt-1 text-xs text-slate-400">
            Tanda tangan langsung di area di atas.
          </p>
        )}
      </div>
    );
  }
);

function resizeCanvas(canvas: HTMLCanvasElement, height: number) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.offsetWidth;
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.scale(dpr, dpr);
}

function paintBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
