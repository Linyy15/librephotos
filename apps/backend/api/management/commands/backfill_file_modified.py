"""Fill ``Photo.file_modified`` for a library indexed before the column existed.

The scan records it from then on (``file_handlers``), so this is the one-off
for an existing library (1.6.0.24): every photo whose file row already knows
its modification time (``File.indexed_mtime_ns``), no disk read at all.
``--dry-run`` says how many rows it would touch.
"""

from __future__ import annotations

import datetime

from django.core.management.base import BaseCommand, CommandParser

from api.models.photo import Photo

BATCH_SIZE = 500


class Command(BaseCommand):
    help = "Record each photo's file modification time from its indexed mtime."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Count the rows that would change without saving anything.",
        )

    def handle(self, *args: object, **options: object) -> None:
        dry_run = bool(options["dry_run"])
        pending = Photo.objects.filter(
            file_modified__isnull=True,
            main_file__indexed_mtime_ns__isnull=False,
        ).select_related("main_file")
        total = pending.count()
        self.stdout.write(f"{total} photo(s) have no file time yet")
        if dry_run:
            self.stdout.write(f"would record {total} time(s)")
            return
        updated = 0
        batch: list[Photo] = []
        for photo in pending.iterator(chunk_size=BATCH_SIZE):
            main_file = photo.main_file
            # The queryset needs the time to back-fill from, but the type says
            # the relation may be absent: skip rather than crash on such a row.
            if main_file is None or main_file.indexed_mtime_ns is None:
                continue
            photo.file_modified = datetime.datetime.fromtimestamp(
                main_file.indexed_mtime_ns / 1_000_000_000, tz=datetime.UTC
            )
            batch.append(photo)
            if len(batch) >= BATCH_SIZE:
                Photo.objects.bulk_update(batch, ["file_modified"])
                updated += len(batch)
                batch = []
        if batch:
            Photo.objects.bulk_update(batch, ["file_modified"])
            updated += len(batch)
        self.stdout.write(f"recorded {updated} time(s)")
