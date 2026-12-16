import React, { useEffect, useRef } from "react";
import { AddyAudioSession, LiveState } from "../lib/audio";
import { AddyEmotion } from "./AddyCoreVisualizer";

export interface ReactingOrbProps {
  session: AddyAudioSession | null;
  state: LiveState;
  themeColor: string;
  activeEmotion?: AddyEmotion;
  characterState: "idle" | "thinking" | "talking";
}

interface SphereDot {
  nx: number;
  ny: number;
  nz: number;
  phase: number;
  baseSize: number;
}

/**
 * Minimalist 3D Fibonacci-sphere dot orb in pure white (#ffffff) over black,
 * expanding and rippling smoothly with live microphone / voice output levels.
 */
export const ReactingOrb: React.FC<ReactingOrbProps> = ({
  session,
  state,
  characterState,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const targetMouseRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const speechVolumeRef = useRef<number>(0);
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      targetMouseRef.current = {
        x: e.clientX / window.innerWidth,
        y: e.clientY / window.innerHeight,
      };
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = (canvas.width = canvas.offsetWidth * dpr);
    let height = (canvas.height = canvas.offsetHeight * dpr);

    // Precompute 280 evenly distributed points on a unit sphere (Fibonacci lattice)
    const dotCount = 280;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const dots: SphereDot[] = Array.from({ length: dotCount }, (_, i) => {
      const y = 1 - (i / (dotCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      return {
        nx: Math.cos(theta) * r,
        ny: y,
        nz: Math.sin(theta) * r,
        phase: (i * 0.37) % (Math.PI * 2),
        baseSize: 1.3 + (i % 3) * 0.35,
      };
    });

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth * dpr;
      height = canvas.height = canvas.offsetHeight * dpr;
    };
    window.addEventListener("resize", handleResize);

    const dataArray = new Uint8Array(64);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      mouseRef.current.x += (targetMouseRef.current.x - mouseRef.current.x) * 0.05;
      mouseRef.current.y += (targetMouseRef.current.y - mouseRef.current.y) * 0.05;

      const centerX = width / 2 + (mouseRef.current.x - 0.5) * 20 * dpr;
      const centerY = height / 2 + (mouseRef.current.y - 0.5) * 16 * dpr;

      // Poll audio analyser (speaking output or listening mic input)
      let audioLevel = 0;
      const activeAnalyser =
        state === "speaking" && session?.outputAnalyser
          ? session.outputAnalyser
          : state === "listening" && session?.inputAnalyser
          ? session.inputAnalyser
          : null;

      if (activeAnalyser) {
        activeAnalyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < 36; i++) sum += dataArray[i];
        audioLevel = Math.min(1, sum / (36 * 125));
      } else if (state === "speaking") {
        audioLevel = 0.28 + Math.sin(timeRef.current * 8) * 0.14;
      } else if (state === "listening") {
        audioLevel = 0.08 + Math.sin(timeRef.current * 4) * 0.04;
      }

      speechVolumeRef.current += (audioLevel - speechVolumeRef.current) * 0.22;
      const vol = speechVolumeRef.current;

      const isThinking = characterState === "thinking" || state === "connecting";
      const timeStep =
        state === "speaking"
          ? 0.032 + vol * 0.03
          : isThinking
          ? 0.024
          : state === "listening"
          ? 0.014
          : 0.008;
      timeRef.current += timeStep;
      const t = timeRef.current;

      const minDim = Math.min(width, height);
      const baseRadius = minDim * 0.165;
      const breathe = Math.sin(t * 1.4) * 3 * dpr;
      const reactiveScale = 1 + vol * 0.42;

      // Slow 3D rotation angles
      const rotY = t * 0.45 + (mouseRef.current.x - 0.5) * 0.6;
      const rotX = Math.sin(t * 0.25) * 0.25 + (mouseRef.current.y - 0.5) * 0.5;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Project & depth-sort dots
      const projected = dots.map((dot, idx) => {
        // Acoustic ripple displacement across the sphere surface
        const freqBin = dataArray[idx % 32] / 255;
        const wave =
          Math.sin(dot.ny * 5 + t * 4.5 + dot.phase) * (vol * 16 + (isThinking ? 5 : 1.2)) * dpr +
          freqBin * vol * 18 * dpr;

        const r = baseRadius * reactiveScale + breathe + wave;

        // Rotate around Y then X
        const x1 = dot.nx * cosY - dot.nz * sinY;
        const z1 = dot.nx * sinY + dot.nz * cosY;
        const y2 = dot.ny * cosX - z1 * sinX;
        const z2 = dot.ny * sinX + z1 * cosX;

        const perspective = 1 / (1 - z2 * 0.28);
        const px = centerX + x1 * r * perspective;
        const py = centerY + y2 * r * perspective;

        // Front dots are bright crisp white; back dots fade softly for 3D depth
        const depthAlpha = Math.max(0.14, Math.min(1, (z2 + 1) * 0.48 + vol * 0.22));
        const size = dot.baseSize * dpr * perspective * (0.85 + vol * 0.45);

        return { px, py, z2, depthAlpha, size };
      });

      projected.sort((a, b) => a.z2 - b.z2);

      for (const p of projected) {
        ctx.fillStyle = `rgba(255, 255, 255, ${p.depthAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [session, state, characterState]);

  return (
    <div className="relative flex items-center justify-center w-full h-full pointer-events-none select-none">
      <canvas ref={canvasRef} className="w-full h-full pointer-events-none" />
    </div>
  );
};
