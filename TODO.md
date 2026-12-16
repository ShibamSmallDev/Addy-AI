# Addy AI — Prioritized To-Do List (Sorted by Easiest & Most Needed)

> **Context:** Stay on the Free Tier (`gemini-3.8-live` / Flash-Lite / OpenCode free models) — do **not** link or use the `$50` billing credits; `opencode` is installed in terminal; `server.ts` & `tools_mouse.py` fixes are active.

---

## P0 — Do Right Now (Quickest Wins, Highest Impact)
1. [x] **Restart `start-addy.bat`** *(Completed)*
2. [-] **Link Billing Account for `$50` API Credits** *(Skipped per user instruction — leave `$50` credits untouched)*
3. [x] **Fix Wake Word `standby` ↔ `listening` Jitter** *(Completed in `src/lib/wakeWord.ts`)*
   - Suppressed transient single-error `"error"` state flickers and added exponential backoff on `onend` restarts.
4. [x] **Fix `opencode` PATH Resolution in `execution/opencode-process.ts`** *(Completed)*
   - Added `%APPDATA%\npm\opencode.cmd` + Windows `.cmd` `shell: true` spawn support so port `4096` launches cleanly.

---

## P1 — Immediate Polish & Accuracy (Low Effort, Needed Soon)
5. [ ] **Enforce `locateElement` First for Desktop Clicks** *(Effort: 15 min | Impact: High)*
   - Ensure prompts/tool routing always call `locateElement` (UIA + OCR) instead of guessing `(x, y)` from the compressed live video stream.
6. [x] **Fix 1280×800 Header Clipping & CSP Console Warnings** *(Completed in `index.html` & `src/App.tsx`)*
   - Adjusted header pill responsive breakpoints and removed `frame-ancestors` from HTML `<meta>` CSP.
7. [ ] **Quick Security Audit (`npm audit` / `pip-audit` / Origin Check)** *(Effort: 20 min | Impact: High)*
   - `npm audit` baseline: 45 vulnerabilities (3 critical, 23 high, 18 moderate, 1 low). Next: review/fix upgradable packages, run `pip-audit`, and confirm `:3000` / `:8765` `Origin` checks.

---

## P2 — High-Value New Features (Medium Effort)
8. [ ] **Transparent Click-Through Desktop Overlay** *(Effort: 1–2 hrs | Impact: High)*
   - Add `drawOverlay` / `clearOverlay` (`WS_EX_LAYERED` + `WS_EX_TRANSPARENT`) so Addy can draw explanations/highlights on screen or stay pinned as a desktop character.
   - *Fastest Python prototype:* [`ethanedits/overlayGUI`](https://github.com/ethanedits/overlayGUI).
   - *Rust path:* [`iwanders/screen_overlay`](https://github.com/iwanders/screen_overlay) or [`ifer47/markeron`](https://github.com/ifer47/markeron).
9. [ ] **Evaluate Useful GitHub Integrations** *(Effort: 30–60 min | Impact: Medium)*
   - [`ChromeDevTools/chrome-devtools-mcp`](https://github.com/ChromeDevTools/chrome-devtools-mcp), [`Infisical/infisical`](https://github.com/Infisical/infisical), [`thesysdev/openui`](https://github.com/thesysdev/openui), and [`Niko1221/Strata`](https://github.com/Niko1221/Strata).

---

## P3 — Long-Term Architecture Upgrade (Largest Effort)
10. [ ] **Migrate Python Desktop Agent (`desktop_agent/`) → Native Rust (`addy-agent`)** *(Effort: 1–2 days | Impact: High)*
    - See [RUST_MIGRATION.md](file:///C:/MY%20PROJECTS/Addy%20AI/RUST_MIGRATION.md): replace the Python `:8765` FastAPI agent with a native Rust binary (`axum`, `uiautomation`, `windows::Media::Ocr::OcrEngine`, `windows-rs` `SendInput` / `enigo`, `windows-capture`), keeping your current browser + Node `:3000` workflow (Tauri v2 window optional later).

---

## Completed
- [x] **Full-bleed Character Video & Fluid Orb** (`AddyCoreVisualizer.tsx`, `ReactingOrb.tsx`)
- [x] **Universal 0–255 Color Matrix & Auto-Reaction** (`themeEngine.ts`, `ThemeSelectorModal.tsx`, `App.tsx`, `server.ts`)
- [x] **Win32 Mouse Precision Fix** (`desktop_agent/tools_mouse.py` — pending restart)
- [x] **Model Upgrades & Flash-Lite Emergency Fallbacks** (`server.ts` — pending restart)
