import React, { useState, useEffect, useMemo } from "react";
import { X, Sparkles, Palette, Check, Sliders, Grid3X3, Copy } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  THEME_PRESETS,
  resolveTheme,
  ThemeColors,
  hexToRgb,
  rgbToHex,
  hslToHex,
  rgbToHsl,
} from "../lib/themeEngine";

interface ThemeSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTheme: string;
  onSelectTheme: (themeId: string) => void;
}

interface SwatchItem {
  hex: string;
  r: number;
  g: number;
  b: number;
}

export const ThemeSelectorModal: React.FC<ThemeSelectorModalProps> = ({
  isOpen,
  onClose,
  activeTheme,
  onSelectTheme,
}) => {
  const [activeTab, setActiveTab] = useState<"grid" | "presets">("grid");
  const [filter, setFilter] = useState<string>("all");
  const [copied, setCopied] = useState<boolean>(false);

  // RGB 0-255 states
  const [r, setR] = useState<number>(244);
  const [g, setG] = useState<number>(114);
  const [b, setB] = useState<number>(182);

  // Sync current active theme into RGB on open or theme change
  useEffect(() => {
    const current = resolveTheme(activeTheme);
    const rgbVal = hexToRgb(current.primary);
    setR(rgbVal.r);
    setG(rgbVal.g);
    setB(rgbVal.b);
  }, [activeTheme, isOpen]);

  const currentHex = useMemo(() => rgbToHex(r, g, b), [r, g, b]);
  const currentHsl = useMemo(() => rgbToHsl(r, g, b), [r, g, b]);
  const currentTheme = resolveTheme(currentHex);

  const handleRgbChange = (newR: number, newG: number, newB: number) => {
    const clampedR = Math.max(0, Math.min(255, Math.round(newR)));
    const clampedG = Math.max(0, Math.min(255, Math.round(newG)));
    const clampedB = Math.max(0, Math.min(255, Math.round(newB)));
    setR(clampedR);
    setG(clampedG);
    setB(clampedB);
    const hex = rgbToHex(clampedR, clampedG, clampedB);
    onSelectTheme(hex);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(currentHex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Generate a rich 0-255 Full-Spectrum Swatch Grid (16 Hues x 6 Tiers + 16 Grayscale 0-255)
  const swatchMatrix = useMemo(() => {
    const hues = [0, 22, 42, 58, 85, 120, 150, 175, 195, 220, 250, 275, 300, 320, 338, 352];
    const tiers = [
      { l: 82, s: 92, label: "Pastel / Soft" },
      { l: 66, s: 100, label: "Bright / Neon" },
      { l: 50, s: 100, label: "Pure Vivid" },
      { l: 38, s: 95, label: "Deep Saturated" },
      { l: 26, s: 90, label: "Jewel / Velvet" },
      { l: 15, s: 85, label: "Dark Atmospheric" },
    ];

    const matrix: SwatchItem[][] = tiers.map((tier) =>
      hues.map((h) => {
        const hex = hslToHex(h, tier.s, tier.l);
        const rgbVal = hexToRgb(hex);
        return { hex, r: rgbVal.r, g: rgbVal.g, b: rgbVal.b };
      })
    );

    // Add Grayscale 0 to 255 row
    const grayRow: SwatchItem[] = [];
    for (let i = 0; i < 16; i++) {
      const val = Math.round((i / 15) * 255);
      const hex = rgbToHex(val, val, val);
      grayRow.push({ hex, r: val, g: val, b: val });
    }
    matrix.push(grayRow);

    return matrix;
  }, []);

  const presetList = Object.values(THEME_PRESETS);
  const filteredPresets =
    filter === "all" ? presetList : presetList.filter((p) => p.category === filter);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 select-none">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-2xl"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", damping: 26, stiffness: 260 }}
            className="relative w-full max-w-3xl bg-[#08030e]/95 border border-white/15 rounded-3xl p-5 sm:p-6 shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_50px_rgba(244,114,182,0.18)] flex flex-col max-h-[92vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <div
                  className="p-2.5 rounded-2xl border shadow-inner transition-colors duration-300"
                  style={{
                    backgroundColor: `${currentHex}22`,
                    borderColor: `${currentHex}55`,
                    color: currentHex,
                  }}
                >
                  <Palette size={20} className="animate-pulse" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-base sm:text-lg text-white flex items-center gap-2">
                    Atmosphere & Color Matrix
                    <Sparkles size={14} className="text-pink-400" />
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-400 font-sans">
                    Universal 0-255 RGB color spectrum grid & 19+ curated atmospheric presets
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition cursor-pointer"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-2 py-3 border-b border-white/10 shrink-0">
              <button
                onClick={() => setActiveTab("grid")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-mono font-medium transition cursor-pointer ${
                  activeTab === "grid"
                    ? "bg-white/15 text-white border border-white/25 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <Grid3X3 size={14} className={activeTab === "grid" ? "text-pink-400" : ""} />
                <span>0-255 Color Grid & Spectrum</span>
              </button>
              <button
                onClick={() => setActiveTab("presets")}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-mono font-medium transition cursor-pointer ${
                  activeTab === "presets"
                    ? "bg-white/15 text-white border border-white/25 shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <Sparkles size={14} className={activeTab === "presets" ? "text-pink-400" : ""} />
                <span>Curated Presets ({presetList.length})</span>
              </button>
            </div>

            {/* Content Area */}
            {activeTab === "grid" ? (
              <div className="flex-1 overflow-y-auto py-3 space-y-4 pr-1 scrollbar-thin">
                {/* 1. Live Color Telemetry & Visualizer Pill */}
                <div
                  className="p-3.5 rounded-2xl border transition-all duration-300 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg"
                  style={{
                    backgroundColor: `${currentHex}15`,
                    borderColor: `${currentHex}40`,
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    {/* Glowing Color Orb Swatch */}
                    <div
                      className="w-12 h-12 rounded-2xl border-2 border-white/40 shadow-[0_0_20px_currentColor] shrink-0 transition-all duration-200"
                      style={{
                        backgroundColor: currentHex,
                        color: currentHex,
                      }}
                    />
                    <div>
                      <div className="text-xs font-semibold text-white tracking-wide flex items-center gap-2">
                        <span>Active Color:</span>
                        <span className="font-mono text-pink-300 uppercase">{currentHex}</span>
                        <button
                          onClick={handleCopyCode}
                          className="text-slate-400 hover:text-white transition cursor-pointer"
                          title="Copy Hex"
                        >
                          {copied ? (
                            <Check size={12} className="text-emerald-400" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                        <span>
                          RGB: <b className="text-red-400">{r}</b>,{" "}
                          <b className="text-emerald-400">{g}</b>,{" "}
                          <b className="text-blue-400">{b}</b> (0-255)
                        </span>
                        <span>
                          HSL: {currentHsl.h}°, {currentHsl.s}%, {currentHsl.l}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      onClick={() => onSelectTheme(currentHex)}
                      className="px-4 py-2 rounded-xl text-xs font-mono font-semibold text-white shadow-md transition cursor-pointer"
                      style={{ backgroundColor: currentHex }}
                    >
                      Apply Atmosphere
                    </button>
                  </div>
                </div>

                {/* 2. THE 0-255 FULL SPECTRUM COLOR GRID */}
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <Grid3X3 size={13} className="text-pink-400" />
                      <span>Full Spectrum Color Grid (Click any color)</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      112 Master Chromatic Nodes + 0-255 Grayscale
                    </span>
                  </div>

                  <div className="space-y-1 overflow-x-auto pb-1">
                    {swatchMatrix.map((row, rowIdx) => (
                      <div key={rowIdx} className="flex gap-1 min-w-[560px]">
                        {row.map((item, colIdx) => {
                          const isPicked =
                            r === item.r && g === item.g && b === item.b;
                          return (
                            <button
                              key={colIdx}
                              onClick={() => handleRgbChange(item.r, item.g, item.b)}
                              className={`flex-1 h-6 rounded-md transition-all duration-150 cursor-pointer relative group ${
                                isPicked
                                  ? "ring-2 ring-white scale-110 z-10 shadow-[0_0_12px_rgba(255,255,255,0.8)]"
                                  : "hover:scale-110 hover:z-10 hover:shadow-md border border-black/20"
                              }`}
                              style={{ backgroundColor: item.hex }}
                              title={`HEX: ${item.hex} | RGB(${item.r}, ${item.g}, ${item.b})`}
                            >
                              {/* Hover Tooltip */}
                              <div className="hidden group-hover:block absolute bottom-full mb-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-black/90 border border-white/20 text-[9px] font-mono text-white whitespace-nowrap pointer-events-none z-30 shadow-lg">
                                {item.hex} ({item.r},{item.g},{item.b})
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5 text-[9.5px] font-mono text-slate-400">
                    <span>← Red / Coral / Yellow / Green / Cyan / Blue / Violet / Rose →</span>
                    <span>Bottom Row: Grayscale [0 → 255]</span>
                  </div>
                </div>

                {/* 3. RGB PRECISION CHANNELS (0 TO 255 SLIDERS & DIRECT INPUTS) */}
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <Sliders size={13} className="text-pink-400" />
                      <span>RGB Precision Channels (Exact 0 to 255 Control)</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      Drag slider or type exact value 0 - 255
                    </span>
                  </div>

                  {/* Red Channel (0-255) */}
                  <div className="flex items-center gap-3">
                    <span className="w-12 text-xs font-mono font-bold text-red-400 shrink-0">
                      RED
                    </span>
                    <div className="relative flex-1 flex items-center">
                      <input
                        type="range"
                        min="0"
                        max="255"
                        value={r}
                        onChange={(e) => handleRgbChange(Number(e.target.value), g, b)}
                        className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                        style={{
                          background: `linear-gradient(to right, rgb(0, ${g}, ${b}), rgb(255, ${g}, ${b}))`,
                        }}
                      />
                    </div>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={r}
                      onChange={(e) => handleRgbChange(Number(e.target.value) || 0, g, b)}
                      className="w-16 px-2 py-1 bg-black/60 border border-white/15 rounded-lg text-center font-mono text-xs text-white focus:outline-none focus:border-red-400"
                    />
                    <span className="text-[10px] font-mono text-slate-400 w-8">/ 255</span>
                  </div>

                  {/* Green Channel (0-255) */}
                  <div className="flex items-center gap-3">
                    <span className="w-12 text-xs font-mono font-bold text-emerald-400 shrink-0">
                      GREEN
                    </span>
                    <div className="relative flex-1 flex items-center">
                      <input
                        type="range"
                        min="0"
                        max="255"
                        value={g}
                        onChange={(e) => handleRgbChange(r, Number(e.target.value), b)}
                        className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                        style={{
                          background: `linear-gradient(to right, rgb(${r}, 0, ${b}), rgb(${r}, 255, ${b}))`,
                        }}
                      />
                    </div>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={g}
                      onChange={(e) => handleRgbChange(r, Number(e.target.value) || 0, b)}
                      className="w-16 px-2 py-1 bg-black/60 border border-white/15 rounded-lg text-center font-mono text-xs text-white focus:outline-none focus:border-emerald-400"
                    />
                    <span className="text-[10px] font-mono text-slate-400 w-8">/ 255</span>
                  </div>

                  {/* Blue Channel (0-255) */}
                  <div className="flex items-center gap-3">
                    <span className="w-12 text-xs font-mono font-bold text-blue-400 shrink-0">
                      BLUE
                    </span>
                    <div className="relative flex-1 flex items-center">
                      <input
                        type="range"
                        min="0"
                        max="255"
                        value={b}
                        onChange={(e) => handleRgbChange(r, g, Number(e.target.value))}
                        className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                        style={{
                          background: `linear-gradient(to right, rgb(${r}, ${g}, 0), rgb(${r}, ${g}, 255))`,
                        }}
                      />
                    </div>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={b}
                      onChange={(e) => handleRgbChange(r, g, Number(e.target.value) || 0)}
                      className="w-16 px-2 py-1 bg-black/60 border border-white/15 rounded-lg text-center font-mono text-xs text-white focus:outline-none focus:border-blue-400"
                    />
                    <span className="text-[10px] font-mono text-slate-400 w-8">/ 255</span>
                  </div>
                </div>

                {/* 4. Instant Color Coordinates & Quick Presets */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-mono text-slate-400 mr-1">Quick 0-255:</span>
                  {[
                    { label: "Hot Pink", r: 255, g: 20, b: 147 },
                    { label: "Sakura", r: 244, g: 114, b: 182 },
                    { label: "Lilac", r: 192, g: 132, b: 252 },
                    { label: "Cyan", r: 34, g: 211, b: 238 },
                    { label: "Emerald", r: 16, g: 185, b: 129 },
                    { label: "Sunset", r: 251, g: 146, b: 60 },
                    { label: "Crimson", r: 244, g: 63, b: 94 },
                    { label: "White (255)", r: 255, g: 255, b: 255 },
                    { label: "Dark (15)", r: 15, g: 15, b: 20 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      onClick={() => handleRgbChange(chip.r, chip.g, chip.b)}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1.5"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: `rgb(${chip.r}, ${chip.g}, ${chip.b})` }}
                      />
                      <span>{chip.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Presets View */
              <div className="flex-1 overflow-y-auto flex flex-col min-h-0">
                {/* Category Filter Tabs */}
                <div className="flex items-center gap-1.5 py-3 border-b border-white/10 overflow-x-auto shrink-0 scrollbar-none">
                  {[
                    { id: "all", label: "All Aesthetics" },
                    { id: "pastel", label: "Girly & Pastel" },
                    { id: "cyber", label: "Cyberpunk & Neon" },
                    { id: "vibrant", label: "Vibrant Nebula" },
                    { id: "nature", label: "Aurora & Nature" },
                    { id: "dark", label: "Stealth Dark" },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setFilter(cat.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition cursor-pointer whitespace-nowrap ${
                        filter === cat.id
                          ? "bg-white/15 text-white border border-white/20 shadow-sm"
                          : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Presets Grid */}
                <div className="flex-1 overflow-y-auto py-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
                  {filteredPresets.map((preset: ThemeColors) => {
                    const isSelected = activeTheme.toLowerCase() === preset.id.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        onClick={() => {
                          onSelectTheme(preset.id);
                          const rgbVal = hexToRgb(preset.primary);
                          setR(rgbVal.r);
                          setG(rgbVal.g);
                          setB(rgbVal.b);
                        }}
                        className={`flex items-center justify-between p-3 rounded-2xl border transition-all duration-200 text-left cursor-pointer group ${
                          isSelected
                            ? "bg-white/15 border-white/40 shadow-[0_0_20px_rgba(255,255,255,0.15)] scale-[1.01]"
                            : "bg-white/[0.03] hover:bg-white/[0.07] border-white/10 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex items-center -space-x-1 shrink-0 p-1 rounded-xl bg-black/40 border border-white/10">
                            <span
                              className="w-4 h-4 rounded-full shadow-sm"
                              style={{ backgroundColor: preset.primary }}
                            />
                            <span
                              className="w-4 h-4 rounded-full shadow-sm"
                              style={{ backgroundColor: preset.secondary }}
                            />
                            <span
                              className="w-4 h-4 rounded-full shadow-sm"
                              style={{ backgroundColor: preset.tertiary }}
                            />
                          </div>
                          <div className="truncate">
                            <div className="text-xs font-semibold text-white tracking-wide truncate group-hover:text-pink-200 transition">
                              {preset.name}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                              {preset.primary} • {preset.category}
                            </div>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="p-1 rounded-full bg-pink-500/20 text-pink-300 border border-pink-400/40 shrink-0">
                            <Check size={14} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Bottom Footer with Direct Color Wheel & Hex Box */}
            <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 bg-white/[0.02] p-3 rounded-2xl mt-2">
              <div className="flex items-center gap-2 text-xs font-sans text-slate-300">
                <span className="font-semibold text-white">Color Coordinates:</span>
                <span className="text-[11px] font-mono text-pink-300">
                  {currentHex} / RGB({r}, {g}, {b})
                </span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex items-center">
                  <input
                    type="color"
                    value={currentHex}
                    onChange={(e) => {
                      const rgbVal = hexToRgb(e.target.value);
                      handleRgbChange(rgbVal.r, rgbVal.g, rgbVal.b);
                    }}
                    className="w-9 h-9 rounded-xl border border-white/20 bg-transparent cursor-pointer overflow-hidden p-0"
                    title="Open Color Wheel"
                  />
                </div>
                <input
                  type="text"
                  value={currentHex}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                      const rgbVal = hexToRgb(val);
                      handleRgbChange(rgbVal.r, rgbVal.g, rgbVal.b);
                    }
                  }}
                  placeholder="#f472b6"
                  className="w-24 px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white text-center focus:outline-none focus:border-pink-400"
                />
                <button
                  onClick={() => onSelectTheme(currentHex)}
                  className="px-4 py-1.5 rounded-xl text-white font-mono text-xs font-semibold shadow-md transition cursor-pointer"
                  style={{ backgroundColor: currentHex }}
                >
                  Apply
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
