"""The tray's Back up database item (1.6.0.29).

One click copies the whole SQLite database with SQLite's online backup API into
this build's ``备份`` folder (or the database's own ``backups`` folder when that
one is missing), with the same integrity check, JSON record and pruning the
pre-update backup uses (``api.runtime.db_backup``). Reading the database takes
a moment, so the menu starts it on a thread and the answer is a notification:
where the copy went, or why it could not be made.

Nothing here touches the running server: the copy is one snapshot, readers and
writers carry on, and the database itself is not changed. PostgreSQL installs
are told to use pg_dump, as the command says.
"""

from __future__ import annotations

import logging

from django.conf import settings
from django.db import DEFAULT_DB_ALIAS, close_old_connections, connections

from api.runtime import db_backup
from librephotos.tray_text import menu_text

logger = logging.getLogger(__name__)


def run(tray: object) -> None:
    """Back up the database now and tell the user; the tray's menu item."""
    notify = getattr(tray, "notify")
    try:
        connection = connections[DEFAULT_DB_ALIAS]
        source = db_backup.sqlite_file(connection)
        directory = db_backup.local_backup_dir(source) if source is not None else None
        db_backup.backup_database(
            connection,
            only_if_pending=False,
            keep=settings.DB_BACKUP_KEEP,
            directory=directory,
        )
        target = db_backup.newest_backup(source) if source is not None else None
        notify(menu_text("Database backed up"), str(target) if target else "")
    except db_backup.BackupError as error:
        notify(menu_text("Backup failed"), str(error))
    except Exception:
        # A tray item must never take the app down: log it and say so.
        logger.exception("Backup: the tray's backup failed")
        notify(menu_text("Backup failed"), "See the log for the reason.")
    finally:
        close_old_connections()
