"""
Desktop automation: precision mouse movement, clicks, scroll, drag.

Features:
- Win32 hardware input via mouse_event (button press/release, wheel notches)
  and SetCursorPos for cursor placement
- Humanized Cubic Bézier curve trajectories for realistic easing
- pyautogui fallback for cursor positioning
"""

from __future__ import annotations

import ctypes
import logging
import math
import os
import random
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import pyautogui
pyautogui.FAILSAFE = False
pyautogui.PAUSE = 0.01

from .registry import ToolError, find_known_name, register

log = logging.getLogger("Addy.desktop.mouse")

BUTTON_MAP = {
    "left": "left",
    "leftbutton": "left",
    "leftclick": "left",
    "primary": "left",
    "lmb": "left",
    "right": "right",
    "rightbutton": "right",
    "rightclick": "right",
    "secondary": "right",
    "rmb": "right",
    "contextmenu": "right",
    "middle": "middle",
    "middlebutton": "middle",
    "middleclick": "middle",
    "mmb": "middle",
    "wheel": "middle",
    "scrollbutton": "middle",
}


def _normalize_button(btn: str) -> str:
    raw = btn.strip().lower()
    mapped = BUTTON_MAP.get(raw)
    if mapped:
        return mapped
    mapped = find_known_name(raw, BUTTON_MAP)
    if mapped:
        return mapped
    raise ToolError(f"Unknown mouse button: {btn}")


# --- Win32 Direct SendInput & SetCursorPos Drivers --------------------------

def _set_cursor_position(x: int, y: int) -> None:
    """Set physical cursor position via Win32 SetCursorPos with PyAutoGUI fallback."""
    try:
        if ctypes.windll.user32.SetCursorPos(int(x), int(y)):
            return
    except Exception:
        pass
    try:
        pyautogui.moveTo(int(x), int(y), _pause=False)
    except Exception:
        pass


def _get_cursor_pos() -> Tuple[int, int]:
    try:
        class POINT(ctypes.Structure):
            _fields_ = [("x", ctypes.c_long), ("y", ctypes.c_long)]
        pt = POINT()
        if ctypes.windll.user32.GetCursorPos(ctypes.byref(pt)):
            return int(pt.x), int(pt.y)
    except Exception:
        pass
    try:
        pos = pyautogui.position()
        return int(pos.x), int(pos.y)
    except Exception:
        return (0, 0)


# --- Cubic Bézier Smooth Easing ---------------------------------------------

def _bezier_point(p0: Tuple[float, float], p1: Tuple[float, float], p2: Tuple[float, float], p3: Tuple[float, float], t: float) -> Tuple[int, int]:
    u = 1.0 - t
    tt = t * t
    uu = u * u
    uuu = uu * u
    ttt = tt * t

    x = uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0]
    y = uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1]
    return int(round(x)), int(round(y))


def _move_smooth(target_x: int, target_y: int, duration: float = 0.25) -> None:
    start_x, start_y = _get_cursor_pos()
    dx = target_x - start_x
    dy = target_y - start_y
    dist = math.hypot(dx, dy)
    if dist < 5:
        _set_cursor_position(target_x, target_y)
        return

    ctrl1 = (start_x + dx * 0.25 + random.uniform(-10, 10), start_y + dy * 0.1 + random.uniform(-10, 10))
    ctrl2 = (start_x + dx * 0.75 + random.uniform(-10, 10), start_y + dy * 0.9 + random.uniform(-10, 10))

    steps = max(8, int(min(40, dist / 20)))
    sleep_interval = max(0.002, duration / steps)

    for i in range(1, steps + 1):
        t = i / steps
        ease_t = 0.5 * (1.0 - math.cos(t * math.pi))
        cur_x, cur_y = _bezier_point((start_x, start_y), ctrl1, ctrl2, (target_x, target_y), ease_t)
        _set_cursor_position(cur_x, cur_y)
        time.sleep(sleep_interval)

    _set_cursor_position(target_x, target_y)


def _to_int(val: Any, default: int = 0) -> int:
    try:
        return int(round(float(val)))
    except (TypeError, ValueError):
        return default


def _to_float(val: Any, default: float = 0.0) -> float:
    try:
        return float(val)
    except (TypeError, ValueError):
        return default


def _primary_screen_size() -> Tuple[int, int]:
    """Return physical (width, height) of the primary monitor."""
    try:
        user32 = ctypes.windll.user32
        w = int(user32.GetSystemMetrics(0))
        h = int(user32.GetSystemMetrics(1))
        if w > 0 and h > 0:
            return (w, h)
    except Exception:
        pass
    try:
        sz = pyautogui.size()
        if sz.width > 0 and sz.height > 0:
            return (int(sz.width), int(sz.height))
    except Exception:
        pass
    return (1920, 1080)


def _normalized_to_physical(
    x: Any,
    y: Any,
    coordinate_space: Optional[str] = None,
) -> Tuple[int, int]:
    """Convert 0-1000 normalized primary-screen coordinates to physical pixels.

    Pass coordinate_space='pixels' to bypass scaling and use raw physical pixels.
    """
    space = (coordinate_space or "normalized").strip().lower()
    if space in ("pixel", "pixels", "px", "physical"):
        return _to_int(x), _to_int(y)

    w, h = _primary_screen_size()
    nx = max(0.0, min(1000.0, _to_float(x)))
    ny = max(0.0, min(1000.0, _to_float(y)))
    px = int(round((nx / 1000.0) * max(1, w - 1)))
    py = int(round((ny / 1000.0) * max(1, h - 1)))
    return px, py


def _physical_to_normalized(px: int, py: int) -> Tuple[int, int]:
    """Convert physical primary-screen pixels to 0-1000 normalized coordinates."""
    w, h = _primary_screen_size()
    nx = int(round(max(0.0, min(1000.0, (px / float(max(1, w - 1))) * 1000.0))))
    ny = int(round(max(0.0, min(1000.0, (py / float(max(1, h - 1))) * 1000.0))))
    return nx, ny


def _debug_log_click(
    action: str,
    raw_x: Any,
    raw_y: Any,
    phys_x: int,
    phys_y: int,
    coordinate_space: Optional[str] = None,
) -> None:
    """When ADDY_DEBUG_CLICKS=1, log exact coordinate mapping and save a crosshair screenshot."""
    if os.environ.get("ADDY_DEBUG_CLICKS", "").strip() != "1":
        return
    w, h = _primary_screen_size()
    log.info(
        "[DEBUG_CLICK] %s raw=(%s, %s) space=%s -> phys=(%d, %d) primary=%dx%d",
        action, raw_x, raw_y, coordinate_space or "normalized", phys_x, phys_y, w, h,
    )
    try:
        from PIL import ImageDraw
        from .tools_vision import _capture_screen

        img = _capture_screen()
        if img is None:
            return
        draw = ImageDraw.Draw(img)
        iw, ih = img.size
        cx = int(round(phys_x * (iw / float(max(1, w)))))
        cy = int(round(phys_y * (ih / float(max(1, h)))))
        r = 18
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(255, 40, 40), width=3)
        draw.line((cx - r - 8, cy, cx + r + 8, cy), fill=(255, 40, 40), width=2)
        draw.line((cx, cy - r - 8, cx, cy + r + 8), fill=(255, 40, 40), width=2)
        out_dir = Path("logs") / "debug_clicks"
        out_dir.mkdir(parents=True, exist_ok=True)
        fname = out_dir / f"{int(time.time() * 1000)}_{action}_{phys_x}_{phys_y}.png"
        img.save(fname)
    except Exception as exc:
        log.debug("[DEBUG_CLICK] Crosshair capture skipped: %s", exc)


# --- Hardware mouse event flags (Win32 mouse_event) -------------------------
MOUSEEVENTF_LEFTDOWN = 0x0002
MOUSEEVENTF_LEFTUP = 0x0004
MOUSEEVENTF_RIGHTDOWN = 0x0008
MOUSEEVENTF_RIGHTUP = 0x0010
MOUSEEVENTF_MIDDLEDOWN = 0x0020
MOUSEEVENTF_MIDDLEUP = 0x0040
MOUSEEVENTF_WHEEL = 0x0800

BUTTON_FLAGS = {
    "left": (MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP),
    "right": (MOUSEEVENTF_RIGHTDOWN, MOUSEEVENTF_RIGHTUP),
    "middle": (MOUSEEVENTF_MIDDLEDOWN, MOUSEEVENTF_MIDDLEUP),
}


def _mouse_event(flags: int, data: int = 0) -> None:
    """Inject a hardware mouse event (button press/release or wheel notch)."""
    ctypes.windll.user32.mouse_event(
        flags, 0, 0, ctypes.c_ulong(data & 0xFFFFFFFF).value, 0
    )


# --- Handlers ---------------------------------------------------------------

@register("mouseMove")
def mouse_move(args: Dict[str, Any]) -> Dict[str, Any]:
    """Move cursor to 0-1000 normalized screen coordinates (or raw pixels if coordinateSpace='pixels')."""
    raw_x = args.get("x", 0)
    raw_y = args.get("y", 0)
    space = args.get("coordinateSpace")
    x, y = _normalized_to_physical(raw_x, raw_y, space)
    smooth = bool(args.get("smooth", False))
    duration = float(args.get("duration", 0.25))

    if smooth:
        _move_smooth(x, y, duration=duration)
    else:
        _set_cursor_position(x, y)

    _debug_log_click("mouseMove", raw_x, raw_y, x, y, space)
    log.info("mouseMove -> norm(%s, %s) phys(%d, %d)", raw_x, raw_y, x, y)
    return {"result": f"Moved cursor to ({x}, {y})", "pixelX": x, "pixelY": y}


@register("mouseMoveRelative")
def mouse_move_relative(args: Dict[str, Any]) -> Dict[str, Any]:
    """Move cursor relative to current position."""
    dx = _to_int(args.get("dx", 0))
    dy = _to_int(args.get("dy", 0))
    cur_x, cur_y = _get_cursor_pos()
    target_x, target_y = cur_x + dx, cur_y + dy
    _set_cursor_position(target_x, target_y)
    log.info("mouseMoveRelative -> (%+d, %+d)", dx, dy)
    return {"result": f"Moved cursor by ({dx:+d}, {dy:+d}) to ({target_x}, {target_y})"}


@register("mouseGetPosition")
def mouse_get_position(args: Dict[str, Any]) -> Dict[str, Any]:
    """Return current cursor coordinates in 0-1000 normalized space plus physical pixels."""
    px, py = _get_cursor_pos()
    nx, ny = _physical_to_normalized(px, py)
    w, h = _primary_screen_size()
    return {
        "result": {
            "x": nx,
            "y": ny,
            "pixelX": px,
            "pixelY": py,
            "screenWidth": w,
            "screenHeight": h,
        }
    }


@register("mouseClick")
def mouse_click(args: Dict[str, Any]) -> Dict[str, Any]:
    """Click at current or specified 0-1000 normalized position with hardware Win32 & PyAutoGUI drivers."""
    x = args.get("x")
    y = args.get("y")
    space = args.get("coordinateSpace")
    btn = _normalize_button(args.get("button", "left"))
    smooth = bool(args.get("smooth", False))

    if x is not None and y is not None:
        target_x, target_y = _normalized_to_physical(x, y, space)
        if smooth:
            _move_smooth(target_x, target_y, duration=0.15)
        else:
            _set_cursor_position(target_x, target_y)
        time.sleep(0.02)
        cur_x, cur_y = target_x, target_y
    else:
        cur_x, cur_y = _get_cursor_pos()

    _debug_log_click(f"mouseClick_{btn}", x, y, cur_x, cur_y, space)

    try:
        down_flag, up_flag = BUTTON_FLAGS[btn]
        _mouse_event(down_flag)
        time.sleep(0.02)
        _mouse_event(up_flag)
    except Exception:
        pyautogui.click(x=cur_x, y=cur_y, button=btn, _pause=False)

    log.info("mouseClick %s at norm(%s, %s) phys(%d, %d)", btn, x, y, cur_x, cur_y)
    return {"result": f"{btn.capitalize()} click executed at ({cur_x}, {cur_y})", "pixelX": cur_x, "pixelY": cur_y}


@register("mouseRightClick")
def mouse_right_click(args: Dict[str, Any]) -> Dict[str, Any]:
    """Right click at current or specified position."""
    args["button"] = "right"
    return mouse_click(args)


@register("mouseDoubleClick")
def mouse_double_click(args: Dict[str, Any]) -> Dict[str, Any]:
    """Double click at current or specified position."""
    mouse_click(args)
    time.sleep(0.08)
    mouse_click(args)
    return {"result": "Double click executed"}


@register("mouseDown")
def mouse_down(args: Dict[str, Any]) -> Dict[str, Any]:
    """Press and hold a mouse button."""
    btn = _normalize_button(args.get("button", "left"))
    _mouse_event(BUTTON_FLAGS[btn][0])
    return {"result": f"{btn.capitalize()} button pressed (held)"}


@register("mouseUp")
def mouse_up(args: Dict[str, Any]) -> Dict[str, Any]:
    """Release a held mouse button."""
    btn = _normalize_button(args.get("button", "left"))
    _mouse_event(BUTTON_FLAGS[btn][1])
    return {"result": f"{btn.capitalize()} button released"}


WHEEL_DELTA = 120

@register("mouseScroll")
def mouse_scroll(args: Dict[str, Any]) -> Dict[str, Any]:
    """Scroll mouse wheel with exact Windows notch scaling."""
    clicks = _to_int(args.get("clicks", 1))
    x = args.get("x")
    y = args.get("y")

    if x is not None and y is not None:
        px, py = _normalized_to_physical(x, y, args.get("coordinateSpace"))
        _set_cursor_position(px, py)
        time.sleep(0.02)

    # Windows wheel convention: positive = up, negative = down.
    _mouse_event(MOUSEEVENTF_WHEEL, clicks * WHEEL_DELTA)
    direction = "up" if clicks > 0 else "down"
    return {"result": f"Scrolled {direction} ({abs(clicks)} notches)"}


@register("mouseDrag")
def mouse_drag(args: Dict[str, Any]) -> Dict[str, Any]:
    """Drag from current position or (startX, startY) to (endX, endY)."""
    space = args.get("coordinateSpace")
    start_x = args.get("startX")
    start_y = args.get("startY")
    end_x, end_y = _normalized_to_physical(
        args.get("endX", args.get("x", 0)),
        args.get("endY", args.get("y", 0)),
        space,
    )
    duration = float(args.get("duration", 0.3))

    if start_x is not None and start_y is not None:
        sx, sy = _normalized_to_physical(start_x, start_y, space)
        _set_cursor_position(sx, sy)
        time.sleep(0.05)

    _mouse_event(MOUSEEVENTF_LEFTDOWN)
    time.sleep(0.05)
    _move_smooth(end_x, end_y, duration=duration)
    time.sleep(0.05)
    _mouse_event(MOUSEEVENTF_LEFTUP)

    log.info("mouseDrag to (%d, %d)", end_x, end_y)
    return {"result": f"Dragged to ({end_x}, {end_y})"}


__all__ = [
    "mouse_move",
    "mouse_move_relative",
    "mouse_get_position",
    "mouse_click",
    "mouse_right_click",
    "mouse_double_click",
    "mouse_down",
    "mouse_up",
    "mouse_scroll",
    "mouse_drag",
]
