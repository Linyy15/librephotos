"""The transcode cache's figures (``api/views/transcode_cache.py``)."""

from rest_framework import serializers


class TranscodeCacheSerializer(serializers.Serializer[None]):
    """``GET /api/video/transcode-cache/``: what the disk cache holds right now.

    ``bytes`` counts finished conversions only; ``in_flight`` are the ones being
    written. ``free_bytes`` is what is left on the volume the cache lives on.
    """

    enabled = serializers.BooleanField(
        help_text="False when the cache has nowhere to write or no room to write in"
    )
    path = serializers.CharField(help_text="The cache directory (empty when disabled)")
    count = serializers.IntegerField(help_text="Finished conversions on disk")
    bytes = serializers.IntegerField(help_text="Their total size")
    max_bytes = serializers.IntegerField(help_text="The cache's size limit")
    min_free_bytes = serializers.IntegerField(
        help_text="Free space the cache must leave on the volume"
    )
    free_bytes = serializers.IntegerField(help_text="Free space on that volume now")
    max_concurrent = serializers.IntegerField(
        help_text="Conversions written at the same time"
    )
    in_flight = serializers.IntegerField(
        help_text="Conversions being written right now"
    )


class TranscodeCacheClearedSerializer(serializers.Serializer[None]):
    """``DELETE /api/video/transcode-cache/``: what emptying it freed."""

    removed = serializers.IntegerField(help_text="Cached conversions deleted")
    freed_bytes = serializers.IntegerField(help_text="Space they held")
