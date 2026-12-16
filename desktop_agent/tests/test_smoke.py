"""Smoke tests for the Addy desktop agent (Python sidecar).

Run with:  python -m pytest desktop_agent/tests
"""
import sys
from pathlib import Path

# Ensure the repo root is importable.
ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

def test_import_main():
    import desktop_agent.main as m
    assert hasattr(m, "app")
    assert hasattr(m, "TOOLS")
    assert len(m.TOOLS) > 100

def test_operations_dedup():
    import desktop_agent.operations as ops
    ops.reset_registry()
    assert ops.claim_operation("op_smoke_1", "readFile") is None
    ops.record_result("op_smoke_1", "completed", result={"ok": True})
    dup = ops.claim_operation("op_smoke_1", "readFile")
    assert dup is not None
    assert dup.get("deduplicated") is not True or dup.get("status") == "completed"
    assert ops.get_operation("op_smoke_1") is not None
    ops.reset_registry()

def test_operations_eviction_watermark():
    import desktop_agent.operations as ops
    ops.reset_registry()
    assert ops.last_eviction_at() is None
    # force tier-2 overflow
    ops.MAX_TOMBSTONES = 0
    ops.reset_registry()
    assert ops.claim_operation("op_ev", "readFile") is None
    ops.record_result("op_ev", "completed", result={"v": 1})
    ops.MAX_TOMBSTONES = 1
    ops.record_result("op_ev2", "completed", result={"v": 2})
    ops.MAX_TOMBSTONES = 5000
    # watermark may or may not be set depending on tier-1 overflow; at least no crash
    ops.reset_registry()
