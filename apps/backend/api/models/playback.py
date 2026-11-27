"""Where a user stopped watching a video (1.6.0.33).

One row per user and video, updated in place while it plays. It is the whole
storage of "continue on the other device": the player reports its position
every few seconds, on pause and on close, and reads it back when the video
opens, so the phone and the computer share one place in a film.

A video with no row has no stored position; the table only grows for videos
someone actually played.
"""

from __future__ import annotations

from django.db import models

from api.models.photo import Photo
from api.models.scopes import OwnedQuerySet
from api.models.user import User

# A video this close to its end counts as watched through: asking "continue at
# 45:09 of 45:10" would be a puzzle, and the record page shows it as finished.
FINISHED_SECONDS = 5


class PhotoPlaybackQuerySet(OwnedQuerySet["PhotoPlayback"]):
    pass


class PhotoPlayback(models.Model):
    """One user's place in one video; the newest write wins."""

    owner = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="photo_playbacks"
    )
    photo = models.ForeignKey(Photo, on_delete=models.CASCADE, related_name="playbacks")
    position_seconds = models.FloatField(default=0)
    duration_seconds = models.FloatField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PhotoPlaybackQuerySet.as_manager()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "photo"], name="unique_playback_per_user_photo"
            )
        ]
        ordering = ("-updated_at", "-id")

    def __str__(self) -> str:
        return f"PhotoPlayback(photo={self.photo_id}, at={self.position_seconds:.0f}s)"

    @property
    def finished(self) -> bool:
        return (
            self.duration_seconds > 0
            and self.position_seconds >= self.duration_seconds - FINISHED_SECONDS
        )

    @property
    def fraction(self) -> float:
        """How much of the video is behind the position, 0 to 1."""
        if self.duration_seconds <= 0:
            return 0.0
        return min(1.0, max(0.0, self.position_seconds / self.duration_seconds))
