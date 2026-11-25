"""Windows "run at logon" for the standalone build (1.6.0.20, LAN sharing).

A per-user registry run key (HKCU\\...\\Run), no admin and no service: the
machine is a personal desktop, not a server, so starting when the user logs on
is the right model. The command re-launches the binary with the same data
folder and (if it was bound to the LAN) --host 0.0.0.0, so the phone can
always reach it after a reboot. Windows-only; elsewhere the functions are
no-ops so tests and source runs stay green.
"""

from __future__ import annotations

import sys

RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"
VALUE_NAME = "LibrePhotos"


def _key():  # pragma: no cover - thin platform shim
    import winreg

    return winreg.OpenKey(
        winreg.HKEY_CURRENT_USER, RUN_KEY, 0, winreg.KEY_SET_VALUE | winreg.KEY_QUERY_VALUE
    )


def build_command(executable: str, data_dir: str | None, lan: bool) -> str:
    """The registry command string: relaunch with the data dir and LAN flag."""
    parts = [f'"{executable}"']
    if data_dir:
        parts.append(f'--data-dir "{data_dir}"')
    if lan:
        parts.extend(["run", "--host", "0.0.0.0"])
    else:
        parts.append("run")
    return " ".join(parts)


def enable(executable: str, data_dir: str | None = None, lan: bool = False) -> None:
    if sys.platform != "win32":
        return
    import winreg

    with _key() as key:
        winreg.SetValueEx(key, VALUE_NAME, 0, winreg.REG_SZ, build_command(executable, data_dir, lan))


def disable() -> None:
    if sys.platform != "win32":
        return
    import winreg

    try:
        with _key() as key:
            winreg.DeleteValue(key, VALUE_NAME)
    except FileNotFoundError:
        return


def is_enabled() -> bool:
    if sys.platform != "win32":
        return False
    import winreg

    try:
        with _key() as key:
            winreg.QueryValueEx(key, VALUE_NAME)
    except (FileNotFoundError, OSError):
        return False
    return True
