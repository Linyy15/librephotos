"""``POST /api/db-backup/export/`` (1.6.0.75): copy a backup to a folder of the user's."""

from rest_framework import serializers


class ExportBackupRequest(serializers.Serializer[None]):
    """Where to put the copy, and which backup (the newest when absent)."""

    target_dir = serializers.CharField(
        help_text="An existing folder the backup is copied into, such as a USB drive"
    )
    name = serializers.CharField(
        required=False,
        allow_blank=False,
        help_text="The backup file to copy; the newest one when left out",
    )


class ExportBackupResponse(serializers.Serializer[None]):
    """Where the copy went."""

    message = serializers.CharField(help_text="What was copied, for the page to show")
    path = serializers.CharField(help_text="The full path of the copy")
    size_bytes = serializers.IntegerField(help_text="How big the copy is")
