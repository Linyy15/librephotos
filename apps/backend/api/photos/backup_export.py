"""Copy a backup where the user wants it (1.6.0.75).

The daily backup stays inside the install, which is useless the day the disk goes. An export
takes one of them to a folder the user names (a USB stick, another drive) and says where it
went and how big it is. The file is copied byte for byte, so it opens on another machine.
"""

from __future__ import annotations

import shutil
from pathlib import Path

from api.jobs.db_backup_job import backup_directory


def export_backup(target_dir: str, name: str | None = None) -> tuple[Path, int]:
    """Copy the newest backup (or ``name``) into ``target_dir``; return its path and size.

    ``target_dir`` must be an existing directory: a typo would otherwise create a folder
    somewhere the user does not look, and the answer must name a real file.
    """
    directory = backup_directory()
    if directory is None:
        raise ValueError("This install keeps no SQLite backups to export.")
    backups = sorted(
        (path for path in directory.glob("librephotos-*.sqlite3") if path.is_file()),
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    if not backups:
        raise ValueError("There is no backup yet. Make one first.")

    source = directory / name if name else backups[0]
    if not source.is_file():
        raise ValueError(f"No backup named {name}.")

    destination_dir = Path(target_dir).expanduser()
    if not destination_dir.is_dir():
        raise ValueError(f"{destination_dir} is not an existing folder.")

    destination = destination_dir / source.name
    if destination.resolve() == source.resolve():
        raise ValueError("The folder already holds this backup; pick another folder.")
    shutil.copy2(source, destination)
    return destination, destination.stat().st_size
