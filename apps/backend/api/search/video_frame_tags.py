"""Labelling a video from several frames instead of its cover (1.6.0.82).

The tagger reads one image, and a video's cover frame is often not what the clip is about: a
label seen once may be an accident, one seen in most frames is the subject. Three frames and a
vote is the cheap fix; a clip ffmpeg cannot read keeps its single-frame tags.
"""

from __future__ import annotations

import logging
import os
import tempfile
from collections import Counter
from collections.abc import Iterable

from api.mime import JPEG_EXTENSION
from api.search.semantic import create_clip_embeddings
from api.video import frames

#: Where along the clip the stills come from, as fractions of its length.
SAMPLE_POINTS = (0.1, 0.5, 0.9)

logger = logging.getLogger(__name__)

#: A label must appear in this many frames to be kept.
MIN_VOTES = 2


def vote(tag_lists: Iterable[Iterable[str]]) -> list[str]:
    """The labels seen in at least ``MIN_VOTES`` frames, most seen first (1.6.0.82)."""
    counts: Counter[str] = Counter()
    for tags in tag_lists:
        counts.update({tag.strip().lower() for tag in tags if tag.strip()})
    kept = [(label, count) for label, count in counts.items() if count >= MIN_VOTES]
    return [label for label, _ in sorted(kept, key=lambda pair: (-pair[1], pair[0]))]


def tags_from_frames(
    path: str, duration: float, transfer: str | None = None
) -> list[str] | None:
    """The tags a vote over the clip's frames agrees on; None when no frame was readable.

    Each still is tagged on its own so one bad frame cannot spoil the others; a clip whose
    frames are all unreadable returns None, which leaves the cover-frame tags in place.
    """
    if not os.path.exists(path) or duration <= 0:
        return None
    per_frame: list[list[str]] = []
    with tempfile.TemporaryDirectory(prefix="lp-tag-frames-") as folder:
        for index, point in enumerate(SAMPLE_POINTS):
            target = os.path.join(folder, f"frame-{index}{JPEG_EXTENSION}")
            try:
                frames.grab_frame(path, duration * point, target, transfer)
            except frames.FrameError:
                continue
            try:
                _embeddings, _magnitudes, tags = create_clip_embeddings(
                    [target], with_tags=True
                )
            except Exception:  # noqa: BLE001 - a failed sidecar call must not end the job
                logger.warning(
                    "No tags from frame %s of %s", index, path, exc_info=True
                )
                continue
            if tags and tags[0]:
                per_frame.append(tags[0])
    if len(per_frame) < MIN_VOTES:
        return None
    return vote(per_frame)
