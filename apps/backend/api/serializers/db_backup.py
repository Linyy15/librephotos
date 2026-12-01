"""``/api/db-backup/`` answers (1.6.0.60)."""

from rest_framework import serializers


class BackupFileSerializer(serializers.Serializer[None]):
    """One backup on disk."""

    name = serializers.CharField(help_text="Its file name, in the backup folder")
    size_bytes = serializers.IntegerField(help_text="Its size on disk")
    created_at = serializers.DateTimeField(help_text="When it was written")


class DatabaseBackupResponse(serializers.Serializer[None]):
    """The backups this install holds, and what the last run said."""

    message = serializers.CharField(
        help_text='What the run reported; "" when only the list was asked for'
    )
    backups = BackupFileSerializer(many=True, help_text="Newest first")
