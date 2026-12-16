# Addy AI — Full Python-to-Rust Migration Plan

> **Goal:** Replace the Python `desktop_agent` (`FastAPI` / `Uvicorn` on `127.0.0.1:8765`) with a native, memory-safe, low-latency Rust service (`addy-agent`), while keeping your existing browser UI + `server.ts` (`POST /execute`, `GET /health`, `GET /mouse/position`) workflow intact (a Tauri v2 desktop window is optional if you ever want a standalone app later).

---

## 1. Why Migrate from Python to Rust
- **No GIL / Interpreter Overhead:** Sub-millisecond input dispatch, zero-copy DXGI/WGC screen capture, and true multi-threaded async I/O (`tokio`).
- **Consistent Win32 / DPI Path:** Setting `DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2` once at process startup ensures `uiautomation`, WinRT OCR, screen capture, and `SetCursorPos`/`SendInput` share exact 1:1 physical pixel coordinates.
- **Single Native Binary:** Compiles to one `.exe` with no Python runtime, virtualenv, or `pip` dependency drift.
- **Memory & Security:** Compile-time memory safety, strict `SAFE_ROOTS` path canonicalization, and Tauri v2 capability ACLs if paired with a Tauri shell.

---

## 2. Target Architecture

```text
React + Vite UI (src/)  <── WebSocket / HTTP ──>  Node Bridge (server.ts :3000)
        │                                                   │
  (Optional Tauri v2 Shell)                        HTTP POST /execute (:8765)
                                                            ▼
                                               Native Rust Agent (addy-agent.exe)
                                               ├── axum HTTP server (127.0.0.1:8765)
                                               ├── Win32 Input & Windows (windows-rs / enigo)
                                               ├── UIA & WinRT OCR (uiautomation / Windows.Media.Ocr)
                                               ├── Screen Capture (windows-capture / DXGI)
                                               └── Click-Through Overlay (screen_overlay / egui)
```

**Contract Compatibility:** Keep the exact JSON schema expected by `tools/desktop-agent-client.ts` and `server.ts`:
- `GET /health` → `{ status, name, version, tools, tool_count, instance_id }`
- `GET /mouse/position` → `{ x, y }`
- `POST /execute` `{ tool, args, op_id }` → `{ ok, result, error, tool, op_id, status, ... }`

---

## 3. Module-by-Module Mapping (`desktop_agent/*.py` → Rust)

| Python Module (`desktop_agent/`) | Current Responsibility | Rust Crate / Win32 Replacement |
| :--- | :--- | :--- |
| `main.py`, `registry.py`, `operations.py` | FastAPI server (`:8765`), 123-tool registry, op deduplication | `axum` + `tokio` + `serde` / `serde_json` + `dashmap` (idempotency/op store) + `windows::Win32::UI::HiDpi::SetProcessDpiAwarenessContext` |
| `tools_mouse.py` | `SetCursorPos`, `mouse_event`, smooth Bézier movement | `windows::Win32::UI::WindowsAndMessaging::SetCursorPos` + `SendInput` (`MOUSEINPUT`) or `enigo` |
| `tools_keyboard.py` | `SendInput` / VK typing, `injectText`, macros | `windows::Win32::UI::Input::KeyboardAndMouse::SendInput` (`KEYBDINPUT` + `KEYEVENTF_UNICODE`) |
| `tools_clipboard.py` | `copySelected`, `pasteClipboard`, `getClipboard`, `clearClipboard` | `arboard` + `SendInput` (`Ctrl+C` / `Ctrl+V`) |
| `tools_vision.py` | `locateElement`, `getScreenElements`, `readScreen` (UIA + OCR) | `uiautomation` (Windows UI Automation `BoundingRectangle` + fuzzy match via `strsim`/`rapidfuzz`) + `windows::Media::Ocr::OcrEngine` (built-in offline Windows OCR) |
| `tools_screenshot.py` | `takeScreenshot`, `saveScreenshot` | `windows-capture` (Windows.Graphics.Capture) or DXGI Desktop Duplication + `image` crate (JPEG/PNG encoding) |
| `tools_windows.py`, `tools_applications.py` | `listWindows`, `focusWindow`, `snapWindow`, `openApplication`, `closeApplication` | `windows-rs` (`EnumWindows`, `SetForegroundWindow`, `ShowWindow`, `SetWindowPos`, `ShellExecuteW`) |
| `tools_files.py` | `createFile`, `readFile`, `readPdf`, `deleteFile` (Recycle Bin), `searchFiles` | `std::fs` / `tokio::fs` + `walkdir` / `ignore` + `trash` (Recycle Bin) + `pdf-extract` / `lopdf` + strict `SAFE_ROOTS` canonicalization |
| `tools_system.py`, `tools_pc.py` | `systemInfo`, `gpuInfo`, volume, brightness, media keys, power | `sysinfo` + `windows-rs` (`IAudioEndpointVolume`, WMI/DXGI, `ExitWindowsEx` gated by confirmation token) |
| `tools_browser.py`, `tools_reach.py`, `tools_websites.py` | Edge CDP semantic tree, click/type/navigate, web search | `chromiumoxide` (native Rust CDP client) + `reqwest` + `scraper` |
| `tools_email.py`, `tools_news.py`, `tools_coding.py`, `tools_startup.py` | IMAP/SMTP, RSS, script runner, Windows startup registry | `lettre` / `async-imap`, `rss` / `feed-rs`, `tokio::process::Command`, `winreg` |
| *(New)* Desktop Overlay | Transparent click-through annotations & pinned character | `iwanders/screen_overlay` (`egui` + `WS_EX_LAYERED` + `WS_EX_TRANSPARENT`) |

---

## 4. Phased Migration Strategy (Zero-Downtime Cutover)

### Phase 0 — Tauri v2 Shell (Optional Parallel Track)
1. Initialize `src-tauri/` with Tauri v2 (`tauri init`) pointing to the existing Vite frontend (`src/`).
2. Port any Electron IPC/preload handlers into `#[tauri::command]` + `capabilities/*.json`.
3. Verify WebView2 microphone and `getDisplayMedia` screen-sharing permissions.
4. Spawn `server.ts` and the agent as Tauri sidecars until Phase 4 completes.

### Phase 1 — Rust Server Skeleton + Core Input (Highest Impact)
1. Create `addy-agent/` Cargo workspace (`axum`, `tokio`, `serde`, `windows`, `arboard`, `tracing`).
2. Call `SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2)` as the first line in `main()`.
3. Implement `/health`, `/mouse/position`, `/execute`, and `operations` deduplication.
4. Port `tools_mouse`, `tools_keyboard`, `tools_clipboard`, and `tools_windows`.
5. Run on a test port (e.g., `8766`) and verify `server.ts` with `DESKTOP_AGENT_URL=http://127.0.0.1:8766`.

### Phase 2 — Vision, UI Automation & Screen Capture
1. Port `locateElement` and `getScreenElements` using the `uiautomation` crate (`BoundingRectangle` + name/role/control-type matching).
2. Port `readScreen` using Windows WinRT `OcrEngine` (eliminates Python RapidOCR/ONNX startup latency).
3. Port `takeScreenshot` / `saveScreenshot` using `windows-capture` (with virtual-desktop bounds support).

### Phase 3 — Files, System, PC Control & Browser CDP
1. Port `tools_files` with `std::fs::canonicalize` + `SAFE_ROOTS` confinement and `trash::delete` (Recycle Bin).
2. Port `tools_system` & `tools_pc` (preserving the two-step token confirmation for `requestPowerAction` / `executePowerAction`).
3. Port `tools_browser` (`desktopBrowser*`) using `chromiumoxide` over Edge's CDP port, or keep Python Playwright as a minimal fallback until CDP parity is verified.

### Phase 4 — Cutover & Optional Enhancements
1. Update `start-addy.bat` (and `server.ts` auto-spawn) to launch `addy-agent.exe` on `127.0.0.1:8765`.
2. Add the transparent click-through overlay (`drawOverlay` / `clearOverlay`) via `screen_overlay`.
3. Retire `desktop_agent/*.py` once all 123 tool parity tests pass.

---

## 5. Critical Requirements & Pitfalls to Preserve
- **Interactive Desktop Session (`WinSta0\Default`):** Always launch `addy-agent.exe` from the user's interactive Windows session (Explorer, Windows Terminal, or Tauri shell) — never from a headless/isolated virtual desktop — so `SetCursorPos`, `SendInput`, and screen capture act on the real display.
- **No Mixed Input Libraries:** Keep all cursor and keyboard injection on Win32 `SetCursorPos` + `SendInput` under one DPI context so coordinates never drift.
- **Security Boundaries:** Bind `axum` strictly to `127.0.0.1:8765`, validate `Origin`/CORS headers, and preserve `SAFE_ROOTS` and power-action confirmation tokens.
