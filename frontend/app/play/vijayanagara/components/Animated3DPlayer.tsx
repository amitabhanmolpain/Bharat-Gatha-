"use client";

import React, { useEffect, useRef } from "react";

export type PlayerFacingDirection = "front" | "back" | "left" | "right";

interface Animated3DPlayerProps {
  direction: PlayerFacingDirection;
  isWalking: boolean;
  windStrength?: number;
  className?: string;
  showShadow?: boolean;
}

const DIRECTIONS: PlayerFacingDirection[] = ["front", "back", "left", "right"];
const WALK_FPS = 6.2; // Deliberate, confident gangster/boss stride cadence

/**
 * Renders the exact pixel-art player sprite across all 4 directions
 * using real Nano Banana 4-frame gangster walk-cycle sprites (with true arm swing,
 * stepping legs, and complete boots) and clean zero-border transparency.
 */
export default function Animated3DPlayer({
  direction,
  isWalking,
  windStrength = 1.0,
  className = "w-24 h-32",
  showShadow = true,
}: Animated3DPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const idleSpritesRef = useRef<Record<PlayerFacingDirection, HTMLImageElement | null>>({
    front: null,
    back: null,
    left: null,
    right: null,
  });
  const walkSpritesRef = useRef<Record<PlayerFacingDirection, (HTMLImageElement | null)[]>>({
    front: [null, null, null, null],
    back: [null, null, null, null],
    left: [null, null, null, null],
    right: [null, null, null, null],
  });
  const stateRef = useRef({ direction, isWalking, windStrength });

  stateRef.current = { direction, isWalking, windStrength };

  useEffect(() => {
    let mounted = true;

    for (const dir of DIRECTIONS) {
      const idleImg = new Image();
      idleImg.src = `/player_anim/idle_${dir}.png`;
      idleImg.onload = () => {
        if (mounted) idleSpritesRef.current[dir] = idleImg;
      };

      for (let i = 0; i < 4; i++) {
        const frameImg = new Image();
        frameImg.src = `/player_anim/walk_${dir}_${i + 1}.png`;
        frameImg.onload = () => {
          if (mounted) walkSpritesRef.current[dir][i] = frameImg;
        };
      }
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const CW = 240;
    const CH = 300;
    canvas.width = CW;
    canvas.height = CH;

    let animId = 0;
    const startTime = performance.now();
    let prevNow = startTime;
    let walkClock = 0;

    const renderFrame = (now: number) => {
      animId = requestAnimationFrame(renderFrame);
      const dt = Math.min(0.05, (now - prevNow) * 0.001);
      prevNow = now;
      const t = (now - startTime) * 0.001;
      const { direction: dir, isWalking: walking } = stateRef.current;

      if (walking) {
        walkClock += dt * WALK_FPS;
      } else {
        walkClock = 0;
      }

      const frameIdx = Math.floor(walkClock) % 4;
      const walkSprite = walking ? walkSpritesRef.current[dir][frameIdx] : null;
      const idleSprite = idleSpritesRef.current[dir] || idleSpritesRef.current.front;
      const sprite =
        walkSprite && walkSprite.complete && walkSprite.naturalWidth > 0
          ? walkSprite
          : idleSprite;

      if (!sprite || !sprite.complete || sprite.naturalWidth === 0) return;

      ctx.clearRect(0, 0, CW, CH);
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      // Normalize height so idle & all 4 walk frames stand at the exact same scale & ground line
      const targetH = CH * 0.92;
      const scale = targetH / sprite.naturalHeight;
      const drawW = sprite.naturalWidth * scale;
      const drawH = targetH;

      // Subtle, grounded boss swagger rhythm on top of the real 4-frame walk cycle
      const strideRad = (walkClock * Math.PI) * 0.5;
      const bossSwaggerTilt = walking ? Math.sin(strideRad) * 0.028 : 0;
      const stepBobY = walking
        ? (frameIdx === 1 || frameIdx === 3 ? -3.0 : 0.5)
        : Math.sin(t * 2.0) * 0.8;

      const centerX = CW * 0.5;
      const groundY = CH - 6;

      ctx.translate(centerX, groundY + stepBobY);
      ctx.rotate(bossSwaggerTilt);
      ctx.drawImage(sprite, -drawW * 0.5, -drawH, drawW, drawH);

      ctx.restore();
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      mounted = false;
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className={`relative flex items-end justify-center pointer-events-none ${className}`}>
      {showShadow && (
        <div
          className={`absolute bottom-0 rounded-full bg-black/55 blur-[3px] pointer-events-none transition-all duration-150 ${
            isWalking ? "w-14 h-3.5" : "w-12 h-3"
          }`}
        />
      )}
      <canvas
        ref={canvasRef}
        className="w-full h-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
        style={{ imageRendering: "pixelated" }}
        aria-label="Animated Player Character"
      />
    </div>
  );
}
