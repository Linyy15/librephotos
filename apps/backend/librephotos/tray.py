"""The standalone build's icon in the notification area (Windows).

Without a console window it is the application's only surface, so it is there
from the first second of a start (#2316): its tooltip and its first, greyed
menu line say what LibrePhotos is doing ("Updating the database (3 of 7)"),
and a notification says so once when that takes long. Before, the icon only
appeared once migrations, startup commands and sidecars were done; after an
update that was minutes of nothing, and users double-clicked again.

Once the server runs, the menu also has Check for updates, and an update
item while a newer release is known: it downloads it, then restarts into it
(#2311, #2788, api/updates/tray.py).

1.6.0.20 (LAN sharing): when the server binds the LAN the tray shows the
LAN address, can copy it to the clipboard, offers a firewall-help message
box, and can toggle Windows "run at logon" (HKCU Run key) so the phone keeps
reaching LibrePhotos after a reboot.
"""

from __future__ import annotations

import os
import subprocess
import sys
import threading
import webbrowser
from collections.abc import Callable
from typing import TYPE_CHECKING

from librephotos.tray_text import menu_text, status_text, tr

if TYPE_CHECKING:
    import pystray
    from PIL import Image

APP_NAME = "LibrePhotos"
# Windows cuts a notification-area tooltip at 127 characters.
_TOOLTIP_LIMIT = 127
# How long a notification waits for the icon to be shown at all.
_SHOWN_TIMEOUT_SECONDS = 5.0

_FIREWALL_HELP = tr(
    (
        "If your phone cannot open LibrePhotos, Windows Firewall is probably "
        "blocking it.\n\n"
        "Open Windows Security -> Firewall & network protection -> "
        "Allow an app through firewall -> Change settings -> find LibrePhotos "
        "(or librephotos.exe) and tick Private.\n\n"
        "Then open the LAN address from the tray menu on your phone."
    ),
    (
        "如果手机打不开 LibrePhotos，多半是 Windows 防火墙拦截了。\n\n"
        "打开：Windows 安全中心 -> 防火墙和网络保护 -> "
        "允许应用通过防火墙 -> 更改设置 -> 找到 LibrePhotos（或 librephotos.exe），"
        "勾选「专用」。\n\n"
        "然后在手机上打开托盘菜单里的局域网地址。"
    ),
)


def tray_image(candidates: tuple[str, ...]) -> Image.Image:
    """The first icon file that exists, or a plain blue square."""
    from PIL import Image

    for candidate in candidates:
        if os.path.exists(candidate):
            return Image.open(candidate)
    return Image.new("RGB", (64, 64), (30, 120, 200))


class Tray:
    """The icon, its status line and its menu.

    Menu: the status (greyed), Open LibrePhotos (the default, a plain click),
    the LAN section (when bound to the LAN), the autostart toggle, the update
    item (while a newer release is known), Check for updates (once Django is
    set up), Open data folder, Open logs, Quit LibrePhotos. Every method is
    safe to call from any thread.
    """

    def __init__(
        self,
        url: str,
        image: Image.Image,
        status: str,
        on_quit: Callable[[], None],
        folders: tuple[str, str],
        lan_urls: list[str] | None = None,
    ) -> None:
        import pystray

        self.url = url
        self._status = status
        self._update_label: str | None = None
        self._update_action: Callable[[], None] | None = None
        self._on_check_updates: Callable[[], None] | None = None
        # The one-click database backup (1.6.0.29); None until the server is up.
        self._on_backup: Callable[[], None] | None = None
        self._shown = threading.Event()
        self._lan_urls = list(lan_urls or [])
        self._autostart = self._read_autostart()
        self._on_quit = on_quit
        data_folder, logs_folder = folders

        def open_folder(path: str) -> Callable[[object, object], None]:
            def open_it(icon: object, item: object) -> None:
                # The icon only exists on Windows (Startup.show_tray).
                if sys.platform == "win32":
                    os.startfile(path)

            return open_it

        def copy_lan(icon: object, item: object) -> None:
            if self._lan_urls:
                self._copy_to_clipboard(self._lan_urls[0])

        def firewall_help(icon: object, item: object) -> None:
            self._show_firewall_help()

        def toggle_autostart(icon: object, item: object) -> None:
            self._toggle_autostart()

        def quit_app(icon: pystray.Icon, item: pystray.MenuItem) -> None:
            on_quit()
            icon.stop()

        lan_items: list[object] = []
        if self._lan_urls:
            primary = self._lan_urls[0]
            lan_items = [
                pystray.MenuItem(
                    lambda item, addr=primary: menu_text("LAN address: ") + addr,
                    None,
                    enabled=False,
                ),
                pystray.MenuItem(menu_text("Copy LAN address"), copy_lan),
                pystray.MenuItem(menu_text("Firewall help"), firewall_help),
                pystray.Menu.SEPARATOR,
            ]

        self.icon = pystray.Icon(
            "librephotos",
            image,
            self._tooltip(),
            menu=pystray.Menu(
                pystray.MenuItem(lambda item: self._status, None, enabled=False),
                pystray.Menu.SEPARATOR,
                pystray.MenuItem(
                    menu_text("Open LibrePhotos"),
                    lambda icon, item: webbrowser.open(url),
                    default=True,
                ),
                *lan_items,
                pystray.MenuItem(
                    self._update_text,
                    lambda icon, item: self._run_update(),
                    visible=self._update_shown,
                    enabled=self._update_enabled,
                ),
                pystray.MenuItem(
                    menu_text("Check for updates"),
                    lambda icon, item: self._check_updates(),
                    visible=self._check_shown,
                ),
                pystray.MenuItem(
                    menu_text("Back up database"),
                    lambda icon, item: self._backup(),
                    visible=self._backup_shown,
                ),
                pystray.MenuItem(
                    menu_text("Open data folder"), open_folder(data_folder)
                ),
                pystray.MenuItem(menu_text("Open logs"), open_folder(logs_folder)),
                pystray.MenuItem(
                    self._autostart_text,
                    toggle_autostart,
                    visible=self._autostart_shown,
                ),
                pystray.Menu.SEPARATOR,
                pystray.MenuItem(menu_text("Quit LibrePhotos"), quit_app),
            ),
        )
        threading.Thread(target=self._run, daemon=True, name="tray").start()

    def _run(self) -> None:
        self.icon.run(setup=self._setup)

    def _setup(self, icon: pystray.Icon) -> None:
        icon.visible = True
        self._shown.set()

    def _tooltip(self) -> str:
        text = f"{APP_NAME}: {self._status}"
        if self._lan_urls:
            text = f"{text} | LAN {self._lan_urls[0]}"
        return text[:_TOOLTIP_LIMIT]

    @property
    def status(self) -> str:
        return self._status

    def set_status(self, status: str) -> None:
        self._status = status_text(status)
        self.icon.title = self._tooltip()
        self.icon.update_menu()

    def _update_text(self, item: object) -> str:
        return self._update_label or ""

    def _update_shown(self, item: object) -> bool:
        return self._update_label is not None

    def _update_enabled(self, item: object) -> bool:
        return self._update_action is not None

    def _run_update(self) -> None:
        # It may download, ask a question or restart: never on the thread
        # that draws the menu.
        action = self._update_action
        if action is not None:
            threading.Thread(target=action, daemon=True, name="tray-update").start()

    def _check_shown(self, item: object) -> bool:
        return self._on_check_updates is not None

    def set_update(self, label: str | None, action: Callable[[], None] | None) -> None:
        """Show the update item with ``label`` (None hides it); choosing it
        runs ``action`` (None greys it out, as while a download runs)."""
        self._update_label = label
        self._update_action = action
        self.icon.update_menu()

    def confirm(self, title: str, text: str) -> bool:
        """A Yes/No question in a message box; True for Yes."""
        if sys.platform != "win32":
            return False
        import ctypes

        yes, yes_no_question = 6, 0x04 | 0x20
        return bool(
            ctypes.windll.user32.MessageBoxW(None, text, title, yes_no_question) == yes
        )

    def enable_update_check(self, on_check: Callable[[], None]) -> None:
        """Show Check for updates, which runs ``on_check`` in a thread of its own."""
        self._on_check_updates = on_check
        self.icon.update_menu()

    def enable_backup(self, on_backup: Callable[[], None]) -> None:
        """Show Back up database, which runs ``on_backup`` in a thread of its own (1.6.0.29)."""
        self._on_backup = on_backup
        self.icon.update_menu()

    def _backup_shown(self, item: object) -> bool:
        return self._on_backup is not None

    def _backup(self) -> None:
        # It reads the whole database: never on the thread that draws the menu.
        if self._on_backup is not None:
            threading.Thread(
                target=self._on_backup, daemon=True, name="tray-backup"
            ).start()

    def _check_updates(self) -> None:
        # It asks GitHub: never on the thread that draws the menu.
        if self._on_check_updates is not None:
            threading.Thread(
                target=self._on_check_updates, daemon=True, name="tray-check"
            ).start()

    def notify(self, title: str, message: str) -> None:
        """A Windows notification ("toast") from the icon."""
        self._shown.wait(_SHOWN_TIMEOUT_SECONDS)
        self.icon.notify(message, title)

    # --- 1.6.0.20 LAN sharing helpers ---

    @staticmethod
    def _read_autostart() -> bool:
        from librephotos import autostart

        return autostart.is_enabled()

    def _autostart_text(self, item: object) -> str:
        if self._autostart:
            return menu_text("Stop starting LibrePhotos when Windows starts")
        return menu_text("Start LibrePhotos when Windows starts")

    def _autostart_shown(self, item: object) -> bool:
        # Only meaningful once the binary path is known (compiled build); from
        # source the toggle is harmless but hidden to avoid confusing devs.
        from librephotos.standalone import standalone_executable

        return standalone_executable() is not None

    def _copy_to_clipboard(self, text: str) -> None:
        if sys.platform != "win32":
            return
        try:
            with subprocess.Popen(
                ["clip.exe"],
                stdin=subprocess.PIPE,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            ) as proc:
                proc.communicate(text.encode("utf-16le"))
        except OSError:
            pass

    def _show_firewall_help(self) -> None:
        if sys.platform != "win32":
            return
        import ctypes

        info = 0x40
        ctypes.windll.user32.MessageBoxW(None, _FIREWALL_HELP, APP_NAME, info)

    def _toggle_autostart(self) -> None:
        from librephotos import autostart
        from librephotos.standalone import standalone_executable

        exe = standalone_executable()
        if exe is None:
            return
        lan = bool(self._lan_urls)
        if self._autostart:
            autostart.disable()
            self._autostart = False
        else:
            data_dir = os.environ.get("BASE_DATA")
            autostart.enable(exe, data_dir, lan=lan)
            self._autostart = True
        self.icon.update_menu()

    def stop(self) -> None:
        self.icon.stop()
