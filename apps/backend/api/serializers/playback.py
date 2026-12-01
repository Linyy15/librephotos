"""The JSON of a video's stored position (1.6.0.33)."""

from __future__ import annotations

from typing import Any

from rest_framework import serializers


class PhotoPlaybackResponse(serializers.Serializer[Any]):
    """Where the user is in a video, and how much of it there is."""

    position_seconds = serializers.FloatField()
    duration_seconds = serializers.FloatField()
    # Null for a video with no stored position yet.
    updated_at = serializers.DateTimeField(allow_null=True)


class PhotoPlaybackRequest(serializers.Serializer[Any]):
    """A position the player is reporting.

    ``duration_seconds`` comes with it because the browser knows the length
    once the file's metadata loads, and a stored position without it cannot
    say whether a film was finished.
    """

    position_seconds = serializers.FloatField(min_value=0)
    duration_seconds = serializers.FloatField(min_value=0)
