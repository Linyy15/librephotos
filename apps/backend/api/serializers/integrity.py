"""The integrity report's shape (``api/views/integrity.py``)."""

from rest_framework import serializers

# The reasons a photo is named; the view reports them and this file types them.
INTEGRITY_REASONS = (
    "missing_file",
    "missing_thumbnail",
    "missing_metadata",
    "unprobed_video",
)


class IntegrityEntrySerializer(serializers.Serializer[None]):
    """One photo the report names."""

    image_hash = serializers.CharField()
    path = serializers.CharField(
        allow_null=True, help_text="null when the file row is gone"
    )
    video = serializers.BooleanField()
    reasons = serializers.ListField(
        child=serializers.ChoiceField(choices=INTEGRITY_REASONS),
        help_text="missing_file, missing_thumbnail, missing_metadata, unprobed_video",
    )


class IntegrityReportSerializer(serializers.Serializer[None]):
    """``GET /api/integrity/``: what is missing from the requester's library."""

    total = serializers.IntegerField(
        help_text="Photos and videos owned by the requester"
    )
    videos = serializers.IntegerField()
    trashed = serializers.IntegerField(help_text="In the trash")
    hidden = serializers.IntegerField(help_text="Hidden from the timeline")
    no_file = serializers.IntegerField(help_text="No file row (detached by a scan)")
    no_thumbnail = serializers.IntegerField(
        help_text="No big thumbnail to show in the grid"
    )
    no_metadata = serializers.IntegerField(help_text="No size or camera details")
    unprobed_videos = serializers.IntegerField(
        help_text="Videos whose codec was never read"
    )
    broken = serializers.IntegerField(
        help_text="Photos with at least one of the problems above"
    )
    entries = IntegrityEntrySerializer(many=True, help_text="The newest few of them")
    listed_limit = serializers.IntegerField(
        help_text="How many entries the list stops at"
    )
