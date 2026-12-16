/**
 * Addy Universal Dynamic Theme Engine
 * Supports 20+ curated aesthetic presets + dynamic procedural generation for ANY 24-bit hex/rgb color.
 */

export interface ThemeColors {
  id: string;
  name: string;
  category: "vibrant" | "pastel" | "cyber" | "nature" | "dark";
  primary: string;      // main vibrant color (hex)
  secondary: string;    // companion/accent color (hex)
  tertiary: string;     // highlight/glow color (hex)
  bgDark: string;       // deepest background color
  bgMid: string;        // mid atmospheric tone
  isDark?: boolean;
}

export const THEME_PRESETS: Record<string, ThemeColors> = {
  rose: {
    id: "rose",
    name: "Sakura Blossom (Girly Pink)",
    category: "pastel",
    primary: "#f472b6",
    secondary: "#fb7185",
    tertiary: "#f9a8d4",
    bgDark: "#0a0209",
    bgMid: "#1f071b",
  },
  cyberpunk: {
    id: "cyberpunk",
    name: "Cyberpunk 2077 (Magenta & Cyan)",
    category: "cyber",
    primary: "#ff007f",
    secondary: "#00f0ff",
    tertiary: "#ffe600",
    bgDark: "#05020c",
    bgMid: "#180622",
  },
  celestial: {
    id: "celestial",
    name: "Celestial Sapphire (Oceanic Blue)",
    category: "vibrant",
    primary: "#0ea5e9",
    secondary: "#06b6d4",
    tertiary: "#60a5fa",
    bgDark: "#03060c",
    bgMid: "#091322",
  },
  violet: {
    id: "violet",
    name: "Amethyst Void (Deep Violet)",
    category: "vibrant",
    primary: "#a855f7",
    secondary: "#c084fc",
    tertiary: "#e879f9",
    bgDark: "#04030a",
    bgMid: "#100b20",
  },
  emerald: {
    id: "emerald",
    name: "Matrix Emerald (Cyber Mint)",
    category: "cyber",
    primary: "#10b981",
    secondary: "#14b8a6",
    tertiary: "#34d399",
    bgDark: "#020706",
    bgMid: "#071512",
  },
  sunset: {
    id: "sunset",
    name: "Sunset Horizon (Peach & Coral)",
    category: "vibrant",
    primary: "#fb923c",
    secondary: "#f43f5e",
    tertiary: "#fdba74",
    bgDark: "#0d0408",
    bgMid: "#200913",
  },
  crimson: {
    id: "crimson",
    name: "Blood Moon (Velvet Crimson)",
    category: "vibrant",
    primary: "#f43f5e",
    secondary: "#ef4444",
    tertiary: "#fb7185",
    bgDark: "#080205",
    bgMid: "#18080f",
  },
  gold: {
    id: "gold",
    name: "Solar Flare (Amber Gold)",
    category: "vibrant",
    primary: "#f59e0b",
    secondary: "#eab308",
    tertiary: "#fde047",
    bgDark: "#070401",
    bgMid: "#150e04",
  },
  lavender: {
    id: "lavender",
    name: "Pastel Lavender (Fairy Lilac)",
    category: "pastel",
    primary: "#c084fc",
    secondary: "#f472b6",
    tertiary: "#ddd6fe",
    bgDark: "#08040f",
    bgMid: "#160e24",
  },
  lime: {
    id: "lime",
    name: "Electric Toxic (Radioactive Lime)",
    category: "cyber",
    primary: "#84cc16",
    secondary: "#10b981",
    tertiary: "#a3e635",
    bgDark: "#030802",
    bgMid: "#0c1808",
  },
  aurora: {
    id: "aurora",
    name: "Aurora Borealis (Northern Lights)",
    category: "nature",
    primary: "#2dd4bf",
    secondary: "#818cf8",
    tertiary: "#a7f3d0",
    bgDark: "#02080d",
    bgMid: "#071724",
  },
  nebula: {
    id: "nebula",
    name: "Stardust Nebula (Cosmic Pink)",
    category: "vibrant",
    primary: "#ec4899",
    secondary: "#8b5cf6",
    tertiary: "#fbcfe8",
    bgDark: "#08020f",
    bgMid: "#170624",
  },
  frost: {
    id: "frost",
    name: "Glacial Frost (Ice Diamond)",
    category: "nature",
    primary: "#38bdf8",
    secondary: "#e0f2fe",
    tertiary: "#bae6fd",
    bgDark: "#02070f",
    bgMid: "#061220",
  },
  charcoal: {
    id: "charcoal",
    name: "Stealth Titanium (Obsidian Dark)",
    category: "dark",
    primary: "#22d3ee",
    secondary: "#6366f1",
    tertiary: "#94a3b8",
    bgDark: "#040509",
    bgMid: "#0d0f18",
  },
  rosegold: {
    id: "rosegold",
    name: "Rose Gold (Luxury Bronze)",
    category: "pastel",
    primary: "#fb7185",
    secondary: "#d97706",
    tertiary: "#fed7aa",
    bgDark: "#0b0406",
    bgMid: "#1c0d12",
  },
  synthwave: {
    id: "synthwave",
    name: "Synthwave Sunset (Retro 80s)",
    category: "cyber",
    primary: "#f43f5e",
    secondary: "#8b5cf6",
    tertiary: "#38bdf8",
    bgDark: "#080214",
    bgMid: "#1b072c",
  },
  matcha: {
    id: "matcha",
    name: "Matcha Blossom (Soft Zen Green)",
    category: "nature",
    primary: "#4ade80",
    secondary: "#a3e635",
    tertiary: "#bbf7d0",
    bgDark: "#030a05",
    bgMid: "#0c1a10",
  },
  bubblegum: {
    id: "bubblegum",
    name: "Bubblegum Pop (Candy Sweet)",
    category: "pastel",
    primary: "#f472b6",
    secondary: "#38bdf8",
    tertiary: "#fbcfe8",
    bgDark: "#0b030f",
    bgMid: "#1e0926",
  },
  monochrome: {
    id: "monochrome",
    name: "Minimal Monochrome (Pure Glass)",
    category: "dark",
    primary: "#f8fafc",
    secondary: "#94a3b8",
    tertiary: "#cbd5e1",
    bgDark: "#030305",
    bgMid: "#0c0d12",
  },
};

/** Convert hex to RGB numbers */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean.split("").map(c => c + c).join("");
  }
  const num = parseInt(clean, 16);
  if (isNaN(num)) return { r: 244, g: 114, b: 182 }; // fallback rose
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/** Convert RGB numbers (0-255) to hex string */
export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** Convert RGB to HSL */
export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** HSL to Hex helper */
export function hslToHex(h: number, s: number, l: number): string {
  l /= 100;
  const a = (s * Math.min(l, 1 - l)) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** Resolves any input (name, alias, or custom #hex) into full ThemeColors */
export function resolveTheme(colorOrKey: string): ThemeColors {
  const lower = (colorOrKey || "rose").toLowerCase().trim();

  // Check direct preset match
  if (THEME_PRESETS[lower]) {
    return THEME_PRESETS[lower];
  }

  // Common aliases
  const aliasMap: Record<string, string> = {
    pink: "rose",
    sakura: "rose",
    girly: "rose",
    blue: "celestial",
    cyan: "celestial",
    sky: "celestial",
    purple: "violet",
    darkpurple: "violet",
    green: "emerald",
    matrix: "emerald",
    mint: "emerald",
    red: "crimson",
    ruby: "crimson",
    blood: "crimson",
    yellow: "gold",
    amber: "gold",
    orange: "sunset",
    coral: "sunset",
    peach: "sunset",
    lilac: "lavender",
    pastel: "lavender",
    neon: "cyberpunk",
    dark: "charcoal",
    stealth: "charcoal",
    black: "charcoal",
    grey: "charcoal",
    gray: "charcoal",
    white: "monochrome",
    pure: "monochrome",
    ice: "frost",
    arctic: "frost",
  };

  if (aliasMap[lower] && THEME_PRESETS[aliasMap[lower]]) {
    return THEME_PRESETS[aliasMap[lower]];
  }

  // Check if it's a hex or rgb string
  if (lower.startsWith("#") || lower.startsWith("rgb")) {
    const rgb = hexToRgb(lower);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

    const primary = lower.startsWith("#") ? lower : hslToHex(hsl.h, hsl.s, hsl.l);
    const secondary = hslToHex((hsl.h + 25) % 360, Math.min(100, hsl.s + 10), Math.max(30, hsl.l - 5));
    const tertiary = hslToHex((hsl.h - 20 + 360) % 360, Math.min(100, hsl.s + 15), Math.min(85, hsl.l + 15));
    const bgDark = hslToHex(hsl.h, Math.min(50, hsl.s * 0.4), 3);
    const bgMid = hslToHex(hsl.h, Math.min(60, hsl.s * 0.5), 8);

    return {
      id: "custom",
      name: `Custom (${primary})`,
      category: "vibrant",
      primary,
      secondary,
      tertiary,
      bgDark,
      bgMid,
    };
  }

  // Fallback to rose (pink girly)
  return THEME_PRESETS.rose;
}

/** Generates rich dynamic background CSS styles for ANY theme or custom hex */
export function generateAtmosphereBackground(theme: ThemeColors): React.CSSProperties {
  const { r: r1, g: g1, b: b1 } = hexToRgb(theme.primary);
  const { r: r2, g: g2, b: b2 } = hexToRgb(theme.secondary);
  const { r: r3, g: g3, b: b3 } = hexToRgb(theme.tertiary);

  return {
    backgroundImage: `
      radial-gradient(circle 1200px at 50% -8%, rgba(${r1}, ${g1}, ${b1}, 0.28), transparent 70%),
      radial-gradient(circle 900px at 85% 15%, rgba(${r2}, ${g2}, ${b2}, 0.22), transparent 60%),
      radial-gradient(circle 900px at 15% 25%, rgba(${r3}, ${g3}, ${b3}, 0.24), transparent 65%),
      radial-gradient(ellipse 120% 80% at 50% 40%, rgba(${r1}, ${g1}, ${b1}, 0.14), transparent 75%),
      linear-gradient(180deg, ${theme.bgMid} 0%, ${theme.bgDark} 55%, #030105 100%)
    `,
    backgroundColor: theme.bgDark,
  };
}

/** Generates Orb palette for ReactingOrb */
export function generateOrbPalette(theme: ThemeColors) {
  const { r: r1, g: g1, b: b1 } = hexToRgb(theme.primary);
  const { r: r2, g: g2, b: b2 } = hexToRgb(theme.secondary);
  const { r: r3, g: g3, b: b3 } = hexToRgb(theme.tertiary);

  return {
    coreLight: "#ffffff",
    coreTint: `rgba(${Math.min(255, r3 + 40)}, ${Math.min(255, g3 + 40)}, ${Math.min(255, b3 + 40)}, 0.95)`,
    shell1: `rgba(${r1}, ${g1}, ${b1}, 0.85)`,
    shell2: `rgba(${r2}, ${g2}, ${b2}, 0.75)`,
    shell3: `rgba(${r3}, ${g3}, ${b3}, 0.60)`,
    outerGlow: `rgba(${r1}, ${g1}, ${b1}, 0.35)`,
    sparkle: `rgba(${Math.min(255, r1 + 30)}, ${Math.min(255, g1 + 30)}, ${Math.min(255, b1 + 30)}, 0.95)`,
    ring: `rgba(${r1}, ${g1}, ${b1}, 0.45)`,
  };
}
