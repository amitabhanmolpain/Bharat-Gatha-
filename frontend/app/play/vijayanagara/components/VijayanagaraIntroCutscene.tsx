"use client";

import React, { useEffect, useRef, useState } from "react";
import Animated3DPlayer from "./Animated3DPlayer";

interface VijayanagaraIntroCutsceneProps {
  isOpen: boolean;
  isMuted?: boolean;
  onComplete: () => void;
}

const TOTAL_DURATION_MS = 16500;

export default function VijayanagaraIntroCutscene({
  isOpen,
  isMuted = false,
  onComplete,
}: VijayanagaraIntroCutsceneProps) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const completedRef = useRef(false);

  const finishCutscene = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsFadingOut(true);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    window.setTimeout(() => {
      onComplete();
    }, 500);
  };

  // Start / cleanup narration audio
  useEffect(() => {
    if (!isOpen) return;
    completedRef.current = false;
    setElapsedMs(0);
    setIsPaused(false);
    setIsFadingOut(false);

    const audio = new Audio("/vijayanagara_intro_narration.wav");
    audio.volume = isMuted ? 0 : 0.9;
    audioRef.current = audio;

    audio.play().catch(() => {
      // Browser autoplay may require gesture; cutscene still plays smoothly visually
    });

    return () => {
      audio.pause();
      audio.currentTime = 0;
      audioRef.current = null;
    };
  }, [isOpen]);

  // Sync mute state
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : 0.9;
    }
  }, [isMuted]);

  // Sync pause/resume with audio
  useEffect(() => {
    if (!audioRef.current) return;
    if (isPaused) {
      audioRef.current.pause();
    } else if (isOpen && !completedRef.current) {
      audioRef.current.play().catch(() => {});
    }
  }, [isPaused, isOpen]);

  // Timeline ticker
  useEffect(() => {
    if (!isOpen || isPaused || isFadingOut) return;
    const interval = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + 100;
        if (next >= TOTAL_DURATION_MS) {
          window.clearInterval(interval);
          finishCutscene();
          return TOTAL_DURATION_MS;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [isOpen, isPaused, isFadingOut]);

  // Keyboard shortcuts (Esc to skip, Space to pause/resume)
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        finishCutscene();
      } else if (e.key === " ") {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen]);

  if (!isOpen) return null;

  // Determine current cinematic beat (0..3)
  const beat =
    elapsedMs < 4600 ? 0 : elapsedMs < 9200 ? 1 : elapsedMs < 13800 ? 2 : 3;

  const progressPct = Math.min(100, (elapsedMs / TOTAL_DURATION_MS) * 100);

  // Dynamic Ken Burns camera framing per beat
  const cameraStyle: React.CSSProperties =
    beat === 0
      ? { transform: "scale(1.18) translate(-3%, 4%)", transition: "transform 4.6s ease-out" }
      : beat === 1
      ? { transform: "scale(1.26) translate(6%, -7%)", transition: "transform 4.2s ease-in-out" }
      : beat === 2
      ? { transform: "scale(1.18) translate(4%, -5%)", transition: "transform 4.2s ease-in-out" }
      : { transform: "scale(1.04) translate(0%, 0%)", transition: "transform 2.8s ease-out" };

  const subtitleText =
    beat === 0
      ? "The year is 1336 AD. On the banks of the Tungabhadra river stands Anegundi — the seat of a new empire, Vijayanagara, ruled by two brothers, Harihara I and Bukka Raya I."
      : beat === 1
      ? "You are a historian from the year 2026. A time machine has brought you here..."
      : beat === 2
      ? "...but no one in this era can ever know that truth. Reveal it, and the consequences will be far worse than disbelief."
      : "Step onto the banks of the Tungabhadra. Speak with Raju, meet Jolly Bhai, and seek Sage Vidyaranya at the Old Fort.";

  return (
    <div
      className={`fixed inset-0 z-[10050] bg-black overflow-hidden select-none transition-opacity duration-500 ${
        isFadingOut ? "opacity-0" : "opacity-100"
      }`}
    >
      <style>{`
        @keyframes cutscenePortalSpin {
          0% { transform: translate(-50%, -50%) rotate(0deg) scale(0.95); }
          50% { transform: translate(-50%, -50%) rotate(180deg) scale(1.08); }
          100% { transform: translate(-50%, -50%) rotate(360deg) scale(0.95); }
        }
        @keyframes cutsceneHeroArrive {
          0% { opacity: 0; transform: translate(-50%, -88%) scale(0.45); filter: brightness(2.6) drop-shadow(0 0 28px #38bdf8); }
          45% { opacity: 1; transform: translate(-50%, -94%) scale(1.05); filter: brightness(1.5) drop-shadow(0 0 18px #38bdf8); }
          100% { opacity: 1; transform: translate(-50%, -90%) scale(1); filter: brightness(1) drop-shadow(0 12px 16px rgba(0,0,0,0.85)); }
        }
        @keyframes cutsceneHeroIdle {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-3px) rotate(0.6deg); }
        }
        @keyframes cutsceneUncleWalkIn {
          0% { opacity: 0; transform: translate(-180%, -92%) scale(0.96); }
          25% { opacity: 1; transform: translate(-120%, -95%) scale(0.98) rotate(-2deg); }
          55% { opacity: 1; transform: translate(-80%, -90%) scale(1.0) rotate(2deg); }
          80% { opacity: 1; transform: translate(-58%, -94%) scale(1.0) rotate(-1.5deg); }
          100% { opacity: 1; transform: translate(-50%, -92%) scale(1.0) rotate(0deg); }
        }
        @keyframes cutsceneGenieSwirl {
          0% { opacity: 0; transform: translate(-50%, -130%) scale(0.2) rotate(-24deg); filter: brightness(2.2); }
          65% { opacity: 1; transform: translate(-50%, -46%) scale(1.08) rotate(6deg); filter: brightness(1.25); }
          100% { opacity: 1; transform: translate(-50%, -50%) scale(1) rotate(0deg); filter: brightness(1); }
        }
        @keyframes cutsceneGenieFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-9px); }
        }
        @keyframes cutsceneCoracleGlide {
          0% { transform: translate(0px, 0px); }
          50% { transform: translate(-38px, -16px); }
          100% { transform: translate(-76px, -28px); }
        }
        @keyframes cutsceneFlash {
          0% { opacity: 0; }
          22% { opacity: 0.72; }
          100% { opacity: 0; }
        }
        @keyframes cutsceneFadeUp {
          0% { opacity: 0; transform: translateY(14px); }
          100% { opacity: 1; transform: translateY(0px); }
        }
      `}</style>

      {/* --- ANIMATED GAME WORLD STAGE --- */}
      <div className="relative w-full h-full overflow-hidden">
        <div className="absolute inset-0 w-full h-full origin-center" style={cameraStyle}>
          {/* Original Game River Crossing Artwork */}
          <img
            src="/bg-vijayanagara-anegundi-river.jpg"
            alt="Tungabhadra River Crossing 1336 AD"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ imageRendering: "pixelated" }}
          />

          {/* Warm Cinematic Sunlight & River Atmosphere */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-amber-900/10 to-black/55 pointer-events-none" />
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[38vw] h-[38vw] rounded-full opacity-40 animate-pulse pointer-events-none"
            style={{
              left: "52%",
              top: "23%",
              background:
                "radial-gradient(circle, rgba(255,228,150,0.6) 0%, rgba(245,175,65,0.2) 45%, rgba(0,0,0,0) 75%)",
              animationDuration: "5s",
            }}
          />

          {/* Animated Coracle Gliding on the Tungabhadra */}
          <img
            src="/coracle_row_1.png"
            alt="Coracle Boat"
            className="absolute w-24 h-auto object-contain pointer-events-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)]"
            style={{
              left: "60%",
              top: "49%",
              imageRendering: "pixelated",
              animation: "cutsceneCoracleGlide 15s linear infinite",
            }}
          />

          {/* --- BEAT 2+: TIME MACHINE CHRONO PORTAL & HERO ARRIVAL --- */}
          {beat >= 1 && (
            <>
              {/* Swirling 2026 Chrono Portal behind Hero */}
              <div
                className={`absolute pointer-events-none transition-opacity duration-1000 ${
                  beat === 1 ? "opacity-95" : "opacity-0"
                }`}
                style={{
                  left: "36%",
                  top: "71%",
                  width: "190px",
                  height: "190px",
                  borderRadius: "9999px",
                  background:
                    "radial-gradient(circle, rgba(224,242,254,0.95) 0%, rgba(56,189,248,0.72) 34%, rgba(245,184,65,0.45) 62%, rgba(0,0,0,0) 76%)",
                  boxShadow: "0 0 60px rgba(56,189,248,0.85), inset 0 0 30px rgba(255,255,255,0.9)",
                  animation: "cutscenePortalSpin 2.6s linear infinite",
                }}
              />

              {/* Brief Chrono-Arrival Flash */}
              {beat === 1 && (
                <div
                  className="absolute inset-0 bg-cyan-200 pointer-events-none"
                  style={{ animation: "cutsceneFlash 1.2s ease-out forwards" }}
                />
              )}

              {/* Player Character (Exact in-game /player.png design) */}
              <div
                className="absolute z-20 pointer-events-none"
                style={{
                  left: "36%",
                  top: "82%",
                  animation: "cutsceneHeroArrive 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                }}
              >
                <div style={{ animation: "cutsceneHeroIdle 2.6s ease-in-out infinite 1.4s" }}>
                  <Animated3DPlayer
                    direction="front"
                    isWalking={false}
                    windStrength={1.65}
                    className="w-32 h-44"
                  />
                </div>
              </div>
            </>
          )}

          {/* --- BEAT 3+: UNCLE (RAJU) WALKS IN & JOLLY BHAI SWIRLS IN --- */}
          {beat >= 2 && (
            <>
              {/* Uncle Companion (Exact in-game /uncle_companion.png design) */}
              <div
                className="absolute z-20 pointer-events-none"
                style={{
                  left: "21%",
                  top: "83%",
                  animation: "cutsceneUncleWalkIn 1.8s ease-out forwards",
                }}
              >
                <div className="relative">
                  <img
                    src="/uncle_companion.png"
                    alt="Raju Companion"
                    className="w-28 h-40 object-contain object-bottom drop-shadow-[0_12px_16px_rgba(0,0,0,0.9)]"
                    style={{ imageRendering: "pixelated" }}
                  />
                  {/* Subtle glowing cyan pulse on his 2026 wrist device */}
                  <span className="absolute right-3 top-[55%] w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee] animate-ping" />
                </div>
              </div>

              {/* Jolly Bhai Genie (Exact in-game /genie_rajasthani_transparent.png design) */}
              <div
                className="absolute z-20 pointer-events-none"
                style={{
                  left: "47%",
                  top: "74%",
                  animation: "cutsceneGenieSwirl 1.3s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                }}
              >
                <div style={{ animation: "cutsceneGenieFloat 2.8s ease-in-out infinite 1.2s" }}>
                  <img
                    src="/genie_rajasthani_transparent.png"
                    alt="Jolly Bhai"
                    className="w-28 h-28 object-contain drop-shadow-[0_0_18px_rgba(56,189,248,0.85)]"
                    style={{ imageRendering: "pixelated" }}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* --- TOP CINEMA LETTERBOX BAR --- */}
        <div className="absolute top-0 inset-x-0 h-16 md:h-20 bg-black/95 border-b border-amber-500/25 flex items-center justify-between px-6 z-30">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_10px_#fbbf24]" />
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-amber-400">
                THE VOICE OF HISTORY • OPENING CUTSCENE
              </div>
              <div className="text-xs md:text-sm font-serif font-bold text-[#f6ede0] tracking-wider">
                VIJAYANAGARA EMPIRE — ANEGUNDI (1336 AD)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="h-9 px-3.5 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider rounded border-2 border-black shadow-[2px_2px_0_0_rgba(0,0,0,1)] cursor-pointer transition-transform active:translate-y-0.5"
              title="Pause / Resume Cutscene (Space)"
            >
              {isPaused ? "▶ Resume" : "⏸ Pause"}
            </button>
            <button
              type="button"
              onClick={finishCutscene}
              className="h-9 px-4 bg-[#fff9ea] hover:bg-white text-black font-black text-xs uppercase tracking-wider rounded border-2 border-black shadow-[2px_2px_0_0_rgba(0,0,0,1)] cursor-pointer transition-transform active:translate-y-0.5"
              title="Skip Opening Cutscene (Esc)"
            >
              {beat === 3 ? "Enter 1336 AD →" : "Skip Intro [Esc]"}
            </button>
          </div>
        </div>

        {/* --- BEAT 1 CENTER ERA TITLE OVERLAY --- */}
        {beat === 0 && (
          <div
            className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center z-20 pointer-events-none"
            style={{ animation: "cutsceneFadeUp 1.1s ease-out forwards" }}
          >
            <div className="text-xs md:text-sm font-mono uppercase tracking-[0.45em] text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] mb-2">
              CHRONICLE I • TUNGABHADRA RIVER
            </div>
            <div className="text-4xl md:text-6xl font-serif font-black tracking-[0.14em] text-[#fff6e5] drop-shadow-[0_6px_24px_rgba(0,0,0,0.95)]">
              ANEGUNDI • 1336 AD
            </div>
            <div className="mt-2 text-xs md:text-sm font-serif italic text-amber-200/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              Seat of Harihara I &amp; Bukka Raya I
            </div>
          </div>
        )}

        {/* --- BEAT 2 CHRONO BADGE --- */}
        {beat === 1 && (
          <div
            className="absolute top-24 left-1/2 -translate-x-1/2 bg-black/75 backdrop-blur-md border border-cyan-400/50 px-5 py-1.5 rounded-full text-cyan-300 text-xs font-mono uppercase tracking-[0.28em] shadow-[0_0_24px_rgba(34,211,238,0.35)] z-20 pointer-events-none"
            style={{ animation: "cutsceneFadeUp 0.6s ease-out forwards" }}
          >
            CHRONO DISPLACEMENT: 2026 → 1336 AD
          </div>
        )}

        {/* --- BOTTOM CINEMA LETTERBOX BAR + NARRATOR SUBTITLES --- */}
        <div className="absolute bottom-0 inset-x-0 bg-black/95 border-t border-amber-500/25 px-6 pt-4 pb-5 z-30 flex flex-col items-center">
          <div
            key={beat}
            className="max-w-3xl text-center"
            style={{ animation: "cutsceneFadeUp 0.55s ease-out forwards" }}
          >
            <p className="text-sm md:text-lg font-serif text-[#fff9ea] leading-relaxed drop-shadow">
              &ldquo;{subtitleText}&rdquo;
            </p>
          </div>

          {/* Cinematic Timeline Progress Bar */}
          <div className="w-full max-w-3xl mt-4 flex items-center gap-3">
            <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400/90 whitespace-nowrap">
              {isPaused ? "PAUSED" : "SPEAKING NARRATION..."}
            </span>
            <div className="flex-1 h-1.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-cyan-300 transition-all duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-white/60">
              {Math.ceil((TOTAL_DURATION_MS - elapsedMs) / 1000)}s
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
