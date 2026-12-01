"""Stills for the private space's grid: one per item, made when it is uploaded.

Opening an album fetches these, not the items: a grid of videos used to pull
every whole file into the browser before it showed anything. A photo is
scaled down by the library's own decoder (so a phone's HEIC or a camera's RAW
works), a video's frame is grabbed by ``api.video.frames``; a file neither can
read keeps no thumbnail and the grid shows a placeholder instead.
"""

from __future__ import annotations

import logging

import pyvips

from api.thumbnails import decoding
from api.vault import storage
from api.vault.models import VaultItem
from api.video import frames

logger = logging.getLogger(__name__)

#: The longest side of a thumbnail. A tile is a couple of hundred pixels on a
#: phone and its double-density screen takes twice that.
THUMB_SIZE = 512
#: The second of a video the still comes from: past a fade-in, before a film
#: has usually changed scene.
VIDEO_FRAME_SECOND = 1.0


def make(item: VaultItem, source_path: str) -> bool:
    """Write the item's thumbnail beside it; False when the file cannot be read.

    Called on upload, where a broken file (a .mov no decoder reads, a photo
    truncated by a cancelled copy) must not fail the upload itself.
    """
    target = storage.thumb_path(item.owner_id, item.stored_name)
    target.parent.mkdir(parents=True, exist_ok=True)
    try:
        if item.media_type == VaultItem.VIDEO:
            frames.grab_frame(source_path, VIDEO_FRAME_SECOND, str(target))
        else:
            picture = decoding.thumbnail(source_path, THUMB_SIZE)
            picture.jpegsave(str(target), Q=82)
    except OSError, ValueError, pyvips.Error, frames.FrameError:
        logger.warning("vault: no thumbnail for item %s", item.pk)
        target.unlink(missing_ok=True)
        return False
    return target.exists()
