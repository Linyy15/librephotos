"""Name the folder the tray's backups are also copied to (1.6.0.31).

The tray's Back up database already writes a copy into ``备份`` beside the
data directory; that copy is on the same disk as the database, so it is not a
copy that survives losing that disk. This command names a second folder (a USB
drive, a network share, a synced folder), and from then on the tray copies each
backup there too, keeping the newest few.

``--clear`` forgets the folder. The tray says where the copy went, and
``check`` reports the off-disk copy as well as the local one.
"""

from argparse import ArgumentParser
from pathlib import Path
from typing import Any

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from api.runtime import db_backup


class Command(BaseCommand):
    help = (
        "Remember the folder the tray copies each database backup to (a drive "
        "other than the data disk). --clear forgets it."
    )

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument(
            "destination",
            nargs="?",
            help="the folder to copy backups into",
        )
        parser.add_argument(
            "--clear",
            action="store_true",
            help="stop copying backups anywhere (forgets the folder)",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        source = Path(settings.BASE_DATA) / "db" / "librephotos.sqlite3"
        if options["clear"]:
            db_backup.write_destination(source, None)
            self.stdout.write("Backups are no longer copied to a second folder.")
            return
        destination = (options["destination"] or "").strip()
        if not destination:
            raise CommandError("Name the folder to copy backups into, or pass --clear.")
        folder = Path(destination).expanduser().resolve()
        if not folder.is_dir():
            raise CommandError(
                f"{folder} is not a folder. Create it first (a USB drive, a "
                "network share, a synced folder)."
            )
        db_backup.write_destination(source, folder)
        self.stdout.write(f"Backups will also be copied to {folder}.")
