"""``manage.py rename_category_albums``: the tagger's English names, in Chinese.

Thing albums are named after the classifier's label ("beach", "street art"). The
library's reader is Chinese, and new albums are created in Chinese already
(``get_album_thing``); this renames the ones made before that. A Chinese album
that already exists takes the photos instead of leaving two albums for one word.

Dry run by default: ``--apply`` writes. Nothing else is touched: titles only, and
no photo, file or count changes.
"""

from __future__ import annotations

from typing import Any

from django.core.management.base import BaseCommand, CommandParser

from api.models import AlbumThing
from api.models.album_thing import refresh_album_thing_photo_counts
from api.models.thing_labels import chinese_label


class Command(BaseCommand):
    help = "Rename thing albums from the classifier's English labels to Chinese."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Write the changes; without it the command only reports them.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        apply = bool(options["apply"])
        renamed = 0
        merged = 0
        for album in AlbumThing.objects.all().order_by("owner_id", "title"):
            chinese = chinese_label(album.title)
            if chinese is None or chinese == album.title:
                continue
            twin = (
                AlbumThing.objects.filter(
                    AlbumThing.objects.owner_q(album.owner),
                    thing_type=album.thing_type,
                    title=chinese,
                )
                .exclude(pk=album.pk)
                .first()
            )
            if twin is None:
                renamed += 1
                self.stdout.write(f"{album.title} -> {chinese}")
                if apply:
                    AlbumThing.objects.filter(pk=album.pk).update(title=chinese)
                continue
            # A Chinese album already holds this word: its photos move there.
            merged += 1
            self.stdout.write(f"{album.title} -> {chinese} (merged into #{twin.pk})")
            if apply:
                twin.photos.add(*album.photos.all())
                AlbumThing.objects.filter(pk=album.pk).delete()
        refresh_album_thing_photo_counts(
            list(AlbumThing.objects.values_list("pk", flat=True))
        )
        verb = "renamed" if apply else "would rename"
        self.stdout.write(self.style.SUCCESS(f"{verb} {renamed}, merged {merged}"))
