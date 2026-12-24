"""Approval-gated desktop control primitives; deliberately not exposed over HTTP yet.

The caller owns the consent UI and must never treat a model response as approval.
An observation and its proposed action are single-use and expire quickly.
"""
from __future__ import annotations

import math
import secrets
import threading
import time
from typing import Any, Protocol


class DesktopError(ValueError):
    pass


class DesktopAdapter(Protocol):
    def capture(self) -> tuple[bytes, int, int]: ...
    def click(self, x: int, y: int) -> None: ...
    def type_text(self, text: str) -> None: ...
    def press(self, key: str) -> None: ...


class DesktopSession:
    """One local session. The adapter is never invoked by proposing an action.

    Stop invalidates pending work; it cannot interrupt an adapter call already running.
    Screenshots can contain private information and must only leave the device with
    explicit user consent. This class does not transmit images or call a model.
    """
    def __init__(self, adapter: DesktopAdapter, *, clock=time.monotonic, ttl: float = 30):
        if not math.isfinite(ttl) or ttl <= 0 or ttl > 60:
            raise ValueError("ttl must be between 0 and 60 seconds")
        self._adapter, self._clock, self._ttl = adapter, clock, ttl
        self._lock = threading.RLock()
        self._active = True
        self._observation: tuple[str, float, int, int] | None = None
        self._pending: tuple[str, float, dict[str, Any]] | None = None

    def _check(self) -> None:
        if not self._active:
            raise DesktopError("Desktop session has stopped")

    def observe(self) -> dict[str, Any]:
        with self._lock:
            self._check()
            self._observation = self._pending = None
            image, width, height = self._adapter.capture()
            if not isinstance(image, bytes) or not image or type(width) is not int or type(height) is not int or width <= 0 or height <= 0:
                raise DesktopError("Invalid desktop capture")
            token = secrets.token_urlsafe(24)
            self._observation = (token, self._clock() + self._ttl, width, height)
            return {"observation_id": token, "image": image, "width": width, "height": height}

    def propose(self, observation_id: str, action: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            self._check()
            obs = self._observation
            if not obs or not isinstance(observation_id, str) or not secrets.compare_digest(obs[0], observation_id) or self._clock() >= obs[1]:
                self._observation = self._pending = None
                raise DesktopError("Observation is invalid or expired; capture a new screen")
            # One proposal per observation, including rejected malformed proposals.
            self._observation = None
            self._pending = None
            if not isinstance(action, dict):
                raise DesktopError("Invalid action")
            kind = action.get("type")
            if kind == "click" and set(action) == {"type", "x", "y"}:
                x, y = action["x"], action["y"]
                if type(x) is not int or type(y) is not int or not (0 <= x < obs[2] and 0 <= y < obs[3]):
                    raise DesktopError("Click is outside the captured screen")
                clean = {"type": kind, "x": x, "y": y}
            elif kind == "type" and set(action) == {"type", "text"}:
                text = action["text"]
                if not isinstance(text, str) or not text or len(text) > 500 or any(ord(c) < 32 for c in text):
                    raise DesktopError("Invalid text")
                clean = {"type": kind, "text": text}
            elif kind == "press" and set(action) == {"type", "key"} and action["key"] in ("enter", "tab", "escape", "backspace", "up", "down", "left", "right"):
                clean = {"type": kind, "key": action["key"]}
            else:
                raise DesktopError("Unsupported action")
            token = secrets.token_urlsafe(24)
            self._pending = (token, obs[1], clean)
            return {"approval_id": token, "action": clean.copy()}

    def approve(self, approval_id: str) -> None:
        """Call only after the user explicitly approves the displayed action."""
        with self._lock:
            self._check()
            pending, self._pending = self._pending, None
            if not pending or not isinstance(approval_id, str) or not secrets.compare_digest(pending[0], approval_id) or self._clock() >= pending[1]:
                raise DesktopError("Approval is invalid or expired")
            action = pending[2]
            if action["type"] == "click":
                self._adapter.click(action["x"], action["y"])
            elif action["type"] == "type":
                self._adapter.type_text(action["text"])
            else:
                self._adapter.press(action["key"])

    def stop(self) -> None:
        with self._lock:
            self._active = False
            self._observation = self._pending = None
