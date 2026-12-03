"""SQLite maintenance: how much space the file wastes, and giving it back (2026-12-03).

SQLite never returns a freed page to the file system. Deleting photos, emptying the trash and
removing ended tasks all leave holes, and a library here had grown to 360 MB of which 257 MB was
free space. ``VACUUM`` rewrites the file without them.

It needs the whole database to itself, so it only runs when nothing is queued or running; the
thresholds below keep it rare.
"""

from __future__ import annotations

import logging
import os

from django.db import connection
from django.utils import timezone

from api.models.task_queue import OPEN_STATUSES, QueuedTask

logger = logging.getLogger(__name__)

# Vacuum when any of these is true. They are deliberately conservative: rewriting a large file
# takes minutes, and doing it while the user works is worse than the wasted space.
FREE_RATIO = 0.30
FREE_BYTES = 100 * 1024 * 1024
MAX_DAYS_BETWEEN = 30


def _scalar(sql: str) -> int:
    with connection.cursor() as cursor:
        cursor.execute(sql)
        row = cursor.fetchone()
    return int(row[0]) if row else 0


def database_file() -> str:
    return str(connection.settings_dict["NAME"])


def free_pages() -> tuple[int, int]:
    """``(free pages, all pages)``."""
    return _scalar("PRAGMA freelist_count"), _scalar("PRAGMA page_count")


def _state_file() -> str:
    return os.path.join(os.path.dirname(database_file()) or ".", "last_vacuum.txt")


def last_vacuum_at() -> str | None:
    path = _state_file()
    if not os.path.exists(path):
        return None
    try:
        with open(path, encoding="utf-8") as handle:
            return handle.read().strip() or None
    except OSError:
        return None


def _remember_vacuum() -> None:
    try:
        with open(_state_file(), "w", encoding="utf-8") as handle:
            handle.write(timezone.now().isoformat())
    except OSError as error:
        logger.warning("could not record the vacuum time: %s", error)


def space_report() -> dict[str, object]:
    """What the file holds and how much of it could be given back."""
    free, total = free_pages()
    page_size = _scalar("PRAGMA page_size")
    path = database_file()
    size = os.path.getsize(path) if os.path.exists(path) else 0
    return {
        "file_bytes": size,
        "free_bytes": free * page_size,
        "free_ratio": (free / total) if total else 0.0,
        "last_vacuum_at": last_vacuum_at(),
    }


def queue_is_idle() -> bool:
    """Whether nothing is queued, running or waiting: the only time a rewrite is safe."""
    return not QueuedTask.objects.filter(status__in=OPEN_STATUSES).exists()


def should_vacuum() -> tuple[bool, str]:
    """Whether a threshold asks for a vacuum now, and which one did."""
    report = space_report()
    ratio = float(report["free_ratio"])
    if ratio >= FREE_RATIO:
        return True, "free pages are %.0f%% of the file" % (ratio * 100)
    free = int(report["free_bytes"])
    if free >= FREE_BYTES:
        return True, "free pages take %.0f MB" % (free / 1024 / 1024)
    last = report["last_vacuum_at"]
    if not last:
        return True, "the file has never been vacuumed"
    try:
        age = timezone.now() - timezone.datetime.fromisoformat(str(last))
    except ValueError:
        return True, "the recorded vacuum time could not be read"
    if age.days >= MAX_DAYS_BETWEEN:
        return True, f"the last vacuum was {age.days} days ago"
    return False, ""


def vacuum() -> dict[str, object]:
    """Rewrite the file without its free pages. Callers check ``queue_is_idle`` first.

    SQLite refuses ``VACUUM`` inside a transaction, so the connection is set to autocommit for the
    call and put back afterwards; the request that asked for it must not be wrapped in one either,
    which is why the view answers without ``ATOMIC_REQUESTS``.
    """
    before = space_report()
    logger.info(
        "vacuuming %s: %.0f MB with %.0f MB free",
        database_file(),
        int(before["file_bytes"]) / 1024 / 1024,
        int(before["free_bytes"]) / 1024 / 1024,
    )
    previous = connection.get_autocommit()
    try:
        if not previous:
            connection.set_autocommit(True)
        with connection.cursor() as cursor:
            cursor.execute("VACUUM")
    finally:
        if not previous:
            connection.set_autocommit(False)
    _remember_vacuum()
    after = space_report()
    saved = max(0, int(before["file_bytes"]) - int(after["file_bytes"]))
    logger.info(
        "vacuum finished: %.0f MB, saved %.0f MB",
        int(after["file_bytes"]) / 1024 / 1024,
        saved / 1024 / 1024,
    )
    return {
        "before_bytes": before["file_bytes"],
        "after_bytes": after["file_bytes"],
        "saved_bytes": saved,
    }


def vacuum_when_idle() -> dict[str, object] | None:
    """The automatic path: vacuum only if a threshold asks and nothing is queued."""
    wanted, reason = should_vacuum()
    if not wanted:
        return None
    if not queue_is_idle():
        logger.info("vacuum wanted (%s) but the queue is busy", reason)
        return None
    logger.info("vacuum starting: %s", reason)
    return vacuum()
