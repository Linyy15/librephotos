"""Fill ``File.size`` for a library indexed before the column existed.

The scan fills it from then on (``get_or_create_file``), so this is a one-off
for an existing library: one stat per file, only where the size is still
unknown. ``--dry-run`` says how many rows it would touch.
"""

from __future__ import annotations

import os

from django.core.management.base import BaseCommand, CommandParser

from api.models.file import File


class Command(BaseCommand):
    help = "Record each indexed file's size on disk where it is still unknown."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Count the rows that would change without saving anything.",
        )

    def handle(self, *args: object, **options: object) -> None:
        dry_run = bool(options["dry_run"])
        pending = File.objects.filter(size__isnull=True)
        total = pending.count()
        self.stdout.write(f"{total} file(s) have no size yet")
        updated = 0
        missing = 0
        for file in pending.iterator(chunk_size=500):
            try:
                size = os.path.getsize(file.path)
            except OSError:
                missing += 1
                continue
            if dry_run:
                updated += 1
                continue
            file.size = size
            file.save(update_fields=["size"])
            updated += 1
        verb = "would record" if dry_run else "recorded"
        self.stdout.write(
            f"{verb} {updated} size(s); {missing} file(s) are not on disk"
        )
