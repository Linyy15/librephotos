"""``manage.py retag_videos``: tag the videos again from several frames (1.6.0.82).

The stored tags of a video came from its cover frame. This clears them and tags each clip again,
so the vote over three frames (api/search/video_frame_tags.py) replaces them. It runs in the
foreground in batches and can be stopped at any time: a clip keeps its cover tags until its turn.
"""

from __future__ import annotations

from typing import Any

from django.core.management.base import BaseCommand, CommandParser

from api.models import Photo
from api.models.photo_caption import PhotoCaption
from api.search.embedding_jobs import (
    photos_with_existing_thumbnail,
    store_clip_embeddings,
)
from api.search.semantic import OPENCLIP

BATCH = 25


def clear_video_tags(photos: list[Photo]) -> None:
    """Drop the cover-frame tags of ``photos`` so the run files new ones."""
    captions = PhotoCaption.objects.filter(photo__in=photos)
    for caption in captions:
        stored = dict(caption.captions_json or {})
        if stored.pop(OPENCLIP, None) is None:
            continue
        caption.captions_json = stored
        caption.save(update_fields=["captions_json"])


class Command(BaseCommand):
    help = "Tag the videos again from three frames each, voting on the labels."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument(
            "--limit", type=int, default=None, help="stop after this many videos"
        )
        parser.add_argument(
            "--batch", type=int, default=BATCH, help="videos per sidecar call"
        )

    def handle(self, *args: Any, **options: Any) -> None:
        limit: int | None = options["limit"]
        size: int = max(1, options["batch"])
        videos = Photo.objects.filter(video=True).order_by("pk")
        if limit:
            videos = videos[:limit]
        total = videos.count()
        self.stdout.write(f"Videos to tag: {total}")
        done = 0
        while done < total:
            batch = list(videos[done : done + size])
            if not batch:
                break
            clear_video_tags(batch)
            ready = photos_with_existing_thumbnail(batch)
            if ready:
                store_clip_embeddings(ready, with_tags=True)
            done += len(batch)
            self.stdout.write(f"  {done}/{total}")
        self.stdout.write(self.style.SUCCESS("Videos re-tagged from their frames."))
