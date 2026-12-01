"""``manage.py thing_labels``: which stored labels are still English (1.6.0.74).

The tagging model names things in English and a map of 421 words turns them into Chinese.
Titles this installation already translated are Chinese, so comparing them against the
English-keyed map says nothing; a label that is still English shows up as English in the
interface, and the test is whether it holds any Chinese character at all.
"""

from __future__ import annotations

import re
from typing import Any

from django.core.management.base import BaseCommand

from api.models import AlbumThing, PhotoCaption
from api.models.thing_labels import ZH_LABELS

CJK = re.compile(r"[\u3400-\u9fff]")


def is_english(text: str) -> bool:
    """Whether ``text`` holds no Chinese character, i.e. it still shows as English."""
    return bool(text.strip()) and CJK.search(text) is None


def english_titles() -> list[str]:
    """The thing albums whose title is still English."""
    titles = AlbumThing.objects.values_list("title", flat=True).distinct()
    return sorted({title for title in titles if title and is_english(title)})


def english_caption_words() -> list[str]:
    """The words of the stored captions that are still English and the map lacks."""
    words: set[str] = set()
    for captions in PhotoCaption.objects.values_list("captions_json", flat=True):
        if isinstance(captions, dict):
            values = [
                part for value in captions.values() for part in str(value).split(",")
            ]
        elif isinstance(captions, list):
            values = [str(value) for value in captions]
        else:
            continue
        for word in values:
            trimmed = word.strip().strip('\x27"').strip().lower()
            if trimmed and is_english(trimmed) and trimmed not in ZH_LABELS:
                words.add(trimmed)
    return sorted(words)


class Command(BaseCommand):
    help = "List the stored thing labels that still show as English."

    def handle(self, *args: Any, **options: Any) -> None:
        titles = english_titles()
        captions = english_caption_words()
        self.stdout.write(f"Labels in the Chinese map: {len(ZH_LABELS)}")
        self.stdout.write(f"Thing albums still English: {len(titles)}")
        for title in titles[:40]:
            self.stdout.write(f"  {title}")
        self.stdout.write(f"Caption words still English and unmapped: {len(captions)}")
        for word in captions[:40]:
            self.stdout.write(f"  {word}")
        if not titles and not captions:
            self.stdout.write("Every stored label is already Chinese.")
