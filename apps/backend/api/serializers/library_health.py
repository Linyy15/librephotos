"""``GET /api/library-health/`` answers (1.6.0.64)."""

from rest_framework import serializers


class LibraryHealthResponse(serializers.Serializer[None]):
    """The counts the Library page offers to fix."""

    photos = serializers.IntegerField(help_text="Photos and videos in the library")
    videos = serializers.IntegerField(help_text="How many of them are videos")
    undated = serializers.IntegerField(
        help_text="Without a capture time: they sit in the timeline's undated group"
    )
    unlocated = serializers.IntegerField(help_text="Without a position")
    without_thumbnail = serializers.IntegerField(help_text="Without a thumbnail")
    duplicates = serializers.IntegerField(
        help_text="Duplicate groups still waiting for a decision"
    )
    trash = serializers.IntegerField(help_text="Items in the trash")
    trash_bytes = serializers.IntegerField(
        help_text="Bytes the items in the trash still hold on disk (1.6.0.70)"
    )
    duplicate_bytes = serializers.IntegerField(
        help_text="Bytes the pending duplicate groups hold beyond one photo each (1.6.0.69)"
    )
    unnamed_people = serializers.IntegerField(
        help_text="People the clustering named Unknown NN, waiting for a name (1.6.0.68)"
    )
