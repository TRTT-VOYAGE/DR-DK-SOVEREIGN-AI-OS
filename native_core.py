"""Optional ctypes bridge to the isolated DR-DK C native core."""
from __future__ import annotations

import ctypes
import os
import sys
from pathlib import Path

MAX_MESSAGE_CHARS = 8000
MAX_MESSAGE_BYTES = MAX_MESSAGE_CHARS * 4
ABI_VERSION = 1
_STATUS_MESSAGES = {
    1: "Invalid native input",
    2: "Message cannot be empty",
    3: "Message is too large",
    4: "Message must be valid UTF-8",
    5: "Message cannot contain NUL bytes",
}


def _candidate_libraries() -> list[Path]:
    candidates: list[Path] = []
    configured = os.environ.get("DRDK_C_CORE_LIBRARY")
    if configured:
        candidates.append(Path(configured).expanduser())

    build_dir = Path(__file__).resolve().parent / "core" / "native" / "c" / "build"
    if sys.platform == "win32":
        names = ["drdk_native_core.dll"]
    elif sys.platform == "darwin":
        names = ["libdrdk_native_core.dylib"]
    else:
        names = ["libdrdk_native_core.so"]
    candidates.extend(build_dir / name for name in names)
    return candidates


def _load_library():
    for path in _candidate_libraries():
        try:
            library = ctypes.CDLL(str(path))
            library.drdk_native_core_abi_version.argtypes = []
            library.drdk_native_core_abi_version.restype = ctypes.c_uint32
            if library.drdk_native_core_abi_version() != ABI_VERSION:
                continue
            library.drdk_validate_utf8.argtypes = [
                ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t, ctypes.c_size_t
            ]
            library.drdk_validate_utf8.restype = ctypes.c_int
            return library
        except (OSError, AttributeError):
            continue
    return None


_LIBRARY = _load_library()
NATIVE_CORE_AVAILABLE = _LIBRARY is not None


def native_core_status() -> dict[str, object]:
    return {
        "available": NATIVE_CORE_AVAILABLE,
        "engine": "C native core" if NATIVE_CORE_AVAILABLE else "Python safety fallback",
        "abi_version": ABI_VERSION if NATIVE_CORE_AVAILABLE else None,
    }


def validate_message(message: str) -> str:
    if not isinstance(message, str):
        raise TypeError("Message must be text")

    text = message.strip()
    if not text:
        raise ValueError("Message cannot be empty")
    if len(text) > MAX_MESSAGE_CHARS:
        raise ValueError("Message is too long (maximum 8000 characters)")

    encoded = text.encode("utf-8")
    if _LIBRARY is not None:
        buffer = (ctypes.c_uint8 * len(encoded)).from_buffer_copy(encoded)
        status = int(_LIBRARY.drdk_validate_utf8(buffer, len(encoded), MAX_MESSAGE_BYTES))
        if status != 0:
            raise ValueError(_STATUS_MESSAGES.get(status, "Native input validation failed"))
        return "c"

    if len(encoded) > MAX_MESSAGE_BYTES:
        raise ValueError("Message is too large")
    if b"\x00" in encoded:
        raise ValueError("Message cannot contain NUL bytes")
    return "python-fallback"
