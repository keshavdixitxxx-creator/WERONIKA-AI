"""Small, explicitly requested Windows controls; never executes generated commands."""
from __future__ import annotations

import ctypes
import os
import subprocess
import time
from urllib.parse import quote


class WindowsControlError(ValueError):
    pass


def perform(data: dict) -> dict:
    action = data.get("action")
    if action not in {"search", "volume", "brightness", "type"}:
        raise WindowsControlError("Unknown Windows action.")
    if os.name != "nt":
        raise WindowsControlError("Windows controls require the Python worker on Windows 11.")
    if action == "search":
        query = data.get("query")
        if not isinstance(query, str) or not query.strip() or len(query) > 200 or any(ord(c) < 32 for c in query):
            raise WindowsControlError("Give a file or folder name of at most 200 characters.")
        # A search URI, not a shell command; Windows displays the results for the user.
        os.startfile("search-ms:query=" + quote(query.strip(), safe=""))
        return {"message": "Opened a File Explorer search. Results depend on Windows indexing and search settings."}
    if action == "volume":
        direction = data.get("direction")
        if direction not in {"up", "down", "mute"}:
            raise WindowsControlError("Choose volume up, down or mute.")
        key = {"up": 0xAF, "down": 0xAE, "mute": 0xAD}[direction]
        for _ in range(1 if direction == "mute" else 5):
            ctypes.windll.user32.keybd_event(key, 0, 0, 0)
            ctypes.windll.user32.keybd_event(key, 0, 2, 0)
        return {"message": "Sent the volume control to Windows."}
    if action == "brightness":
        direction = data.get("direction")
        if direction not in {"up", "down"}:
            raise WindowsControlError("Choose brightness up or down.")
        delta = 10 if direction == "up" else -10
        # Only the fixed integer above is interpolated. WMI typically controls built-in displays.
        script = ("$ErrorActionPreference='Stop'; "
                  "$m=Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness | Select-Object -First 1; "
                  "if (!$m) { throw 'No adjustable display' }; "
                  f"$v=[byte][Math]::Min(100,[Math]::Max(0,([int]$m.CurrentBrightness+({delta})))); "
                  "$b=Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods | Select-Object -First 1; "
                  "if (!$b) { throw 'No brightness control' }; "
                  "Invoke-CimMethod -InputObject $b -MethodName WmiSetBrightness -Arguments @{Brightness=$v;Timeout=[uint32]0} | Out-Null")
        try:
            result = subprocess.run(["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", script], capture_output=True, timeout=8, check=False)
        except (OSError, subprocess.TimeoutExpired) as exc:
            raise WindowsControlError("Windows brightness control did not respond.") from exc
        if result.returncode:
            raise WindowsControlError("Could not change brightness. This display may not support Windows brightness control; external monitors often need their own controls.")
        return {"message": "Changed the supported display brightness by 10%."}
    text = data.get("text")
    if data.get("confirmed") is not True or not isinstance(text, str) or not text or len(text) > 2000:
        raise WindowsControlError("Review and confirm text of up to 2000 characters before typing.")
    if any(ord(c) < 32 or ord(c) == 127 for c in text):
        raise WindowsControlError("The text contains unsupported control characters.")
    # A short delay lets the user focus the intended document. No Enter is submitted:
    # no newline or tab is accepted, and no clipboard or shell commands are used.
    time.sleep(5)
    from ctypes import wintypes
    ulong_ptr = ctypes.c_size_t
    class KEYBDINPUT(ctypes.Structure):
        _fields_ = [("wVk", wintypes.WORD), ("wScan", wintypes.WORD), ("dwFlags", wintypes.DWORD), ("time", wintypes.DWORD), ("dwExtraInfo", ulong_ptr)]
    class MOUSEINPUT(ctypes.Structure):
        _fields_ = [("dx", wintypes.LONG), ("dy", wintypes.LONG), ("mouseData", wintypes.DWORD), ("dwFlags", wintypes.DWORD), ("time", wintypes.DWORD), ("dwExtraInfo", ulong_ptr)]
    class HARDWAREINPUT(ctypes.Structure):
        _fields_ = [("uMsg", wintypes.DWORD), ("wParamL", wintypes.WORD), ("wParamH", wintypes.WORD)]
    class INPUTUNION(ctypes.Union):
        _fields_ = [("ki", KEYBDINPUT), ("mi", MOUSEINPUT), ("hi", HARDWAREINPUT)]
    class INPUT(ctypes.Structure):
        _anonymous_ = ("value",)
        _fields_ = [("type", wintypes.DWORD), ("value", INPUTUNION)]
    user32 = ctypes.windll.user32
    user32.SendInput.argtypes = (wintypes.UINT, ctypes.POINTER(INPUT), ctypes.c_int)
    user32.SendInput.restype = wintypes.UINT
    units = text.encode("utf-16-le", errors="strict")
    for i in range(0, len(units), 2):
        code = int.from_bytes(units[i:i+2], "little")
        events = (INPUT * 2)(INPUT(type=1, ki=KEYBDINPUT(0, code, 4, 0, 0)), INPUT(type=1, ki=KEYBDINPUT(0, code, 6, 0, 0)))
        if user32.SendInput(2, events, ctypes.sizeof(INPUT)) != 2:
            raise WindowsControlError("Windows blocked typing; some text may already have been entered. Check the focused application before retrying.")
    return {"message": "Typed the approved text into the focused application. Please review it."}
