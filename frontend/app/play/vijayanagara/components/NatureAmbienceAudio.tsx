"use client";

import { useEffect, useRef } from "react";

interface NatureAmbienceAudioProps {
  enabled: boolean;
  muted: boolean;
  volume?: number;
}

/**
 * Procedural riverbank nature soundscape (gentle flowing Tungabhadra river water,
 * soft breeze, and occasional distant birdsong) using the Web Audio API.
 */
export default function NatureAmbienceAudio({
  enabled,
  muted,
  volume = 0.22,
}: NatureAmbienceAudioProps) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const birdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    const startAudio = () => {
      if (cancelled || ctxRef.current) return;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      // 1. Pink noise buffer (4 seconds looping) for river water + gentle wind
      const bufferSize = ctx.sampleRate * 4;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }

      // River stream layer (bandpass around 420Hz with slow LFO swell)
      const riverSource = ctx.createBufferSource();
      riverSource.buffer = noiseBuffer;
      riverSource.loop = true;

      const riverFilter = ctx.createBiquadFilter();
      riverFilter.type = "bandpass";
      riverFilter.frequency.value = 420;
      riverFilter.Q.value = 0.7;

      const riverGain = ctx.createGain();
      riverGain.gain.value = 0.55;

      const riverLfo = ctx.createOscillator();
      riverLfo.frequency.value = 0.12;
      const riverLfoGain = ctx.createGain();
      riverLfoGain.gain.value = 110;
      riverLfo.connect(riverLfoGain);
      riverLfoGain.connect(riverFilter.frequency);
      riverLfo.start();

      riverSource.connect(riverFilter);
      riverFilter.connect(riverGain);
      riverGain.connect(masterGain);
      riverSource.start();

      // Gentle breeze layer (soft lowpass around 240Hz)
      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "lowpass";
      windFilter.frequency.value = 240;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.35;

      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);
      windSource.start();

      // 2. Occasional distant tropical bird chirps
      const scheduleBirdChirp = () => {
        if (cancelled || !ctxRef.current || !masterGainRef.current) return;
        const delayMs = 2600 + Math.random() * 4800;
        birdTimerRef.current = window.setTimeout(() => {
          if (cancelled || !ctxRef.current || !masterGainRef.current) return;
          if (ctxRef.current.state === "running") {
            const now = ctxRef.current.currentTime;
            const chirpCount = Math.random() > 0.45 ? 2 : 1;
            const baseFreq = 2200 + Math.random() * 1400;

            for (let c = 0; c < chirpCount; c++) {
              const osc = ctxRef.current.createOscillator();
              const gain = ctxRef.current.createGain();
              const startAt = now + c * 0.14;
              osc.type = "sine";
              osc.frequency.setValueAtTime(baseFreq, startAt);
              osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, startAt + 0.055);
              osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, startAt + 0.11);

              gain.gain.setValueAtTime(0.0001, startAt);
              gain.gain.linearRampToValueAtTime(0.08, startAt + 0.025);
              gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.12);

              osc.connect(gain);
              gain.connect(masterGainRef.current);
              osc.start(startAt);
              osc.stop(startAt + 0.13);
            }
          }
          scheduleBirdChirp();
        }, delayMs);
      };

      scheduleBirdChirp();
    };

    // Start immediately if allowed, or unlock on first user interaction
    const unlock = () => {
      if (!ctxRef.current) {
        startAudio();
      } else if (ctxRef.current.state === "suspended") {
        void ctxRef.current.resume();
      }
    };

    startAudio();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      if (birdTimerRef.current !== null) {
        window.clearTimeout(birdTimerRef.current);
        birdTimerRef.current = null;
      }
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
        masterGainRef.current = null;
      }
    };
  }, [enabled]);

  // React to mute / volume changes live
  useEffect(() => {
    if (masterGainRef.current && ctxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        muted ? 0 : volume,
        ctxRef.current.currentTime,
        0.15
      );
    }
  }, [muted, volume]);

  return null;
}
