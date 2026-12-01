"""The disks a user's library lives on, for the sidebar's storage card.

``GET /api/library/disk-usage/`` answers one row per volume that holds one
of the library's roots (#123): the real capacity of the photo disk, where a
Windows status card once read drive letters through a Node helper next to
the server. Two roots on one volume answer one row (the scan directory
first), and a disk that cannot be read now — a removable drive that is
unplugged — answers ``available: false`` with no numbers, so the card can
grey them out instead of guessing.
"""

from __future__ import annotations

import os
import shutil
from typing import TypedDict

from api.models import User
from api.photos.paths import library_roots


class LibraryDiskEntry(TypedDict):
    """One volume that holds a root of a user's library."""

    #: The volume as the user spells it: a drive letter (``G:``), a UNC
    #: share, or the root path itself where paths have no drive.
    volume: str
    #: The first root on that volume; the scan directory comes first.
    path: str
    #: Whether the disk's numbers could be read now.
    available: bool
    total_storage: int | None
    used_storage: int | None
    free_storage: int | None


def _volume_key(root: str) -> str:
    """What groups two roots on the same volume.

    The drive letter or UNC share is it on Windows, whatever the case and
    the separators of the paths; everywhere else the device id is, and a
    root that cannot even be stat'ed groups with nothing but itself.
    """
    drive, _ = os.path.splitdrive(root)
    if drive:
        return drive.upper()
    try:
        return f"dev:{os.stat(root).st_dev}"
    except OSError:
        return f"path:{root}"


def _volume_name(root: str) -> str:
    """The volume's short name: the drive letter, or the root itself."""
    drive, _ = os.path.splitdrive(root)
    if not drive:
        return root
    return drive.upper() if len(drive) == 2 and drive.endswith(":") else drive


def library_disk_usage(user: User) -> list[LibraryDiskEntry]:
    """One disk per volume of ``user``'s roots, the scan directory's first."""
    disks: list[LibraryDiskEntry] = []
    seen: set[str] = set()
    for root in library_roots(user):
        key = _volume_key(root)
        if key in seen:
            continue
        seen.add(key)
        try:
            total, used, free = shutil.disk_usage(root)
        except OSError:
            disks.append(
                LibraryDiskEntry(
                    volume=_volume_name(root),
                    path=root,
                    available=False,
                    total_storage=None,
                    used_storage=None,
                    free_storage=None,
                )
            )
            continue
        disks.append(
            LibraryDiskEntry(
                volume=_volume_name(root),
                path=root,
                available=True,
                total_storage=total,
                used_storage=used,
                free_storage=free,
            )
        )
    return disks
