"""The answer of ``GET /api/library/disk-usage/``: the library's disks."""

from rest_framework import serializers


class LibraryDiskSerializer(serializers.Serializer[None]):
    """One volume that holds a root of the library."""

    # Named volume, not label: DRF's Field already has a ``label``.
    volume = serializers.CharField(
        help_text="The volume as the user spells it: a drive letter (G:), a "
        "UNC share, or the root path itself where paths have no drive"
    )
    path = serializers.CharField(
        help_text="The first root on that volume; the scan directory comes first"
    )
    available = serializers.BooleanField(
        help_text="The disk's numbers could be read now; a removable drive "
        "that is unplugged answers false with no numbers"
    )
    total_storage = serializers.IntegerField(
        allow_null=True, help_text="The disk's size in bytes, or null while unavailable"
    )
    used_storage = serializers.IntegerField(
        allow_null=True, help_text="The disk's used bytes, or null while unavailable"
    )
    free_storage = serializers.IntegerField(
        allow_null=True, help_text="The disk's free bytes, or null while unavailable"
    )


class LibraryDiskUsageSerializer(serializers.Serializer[None]):
    """Every disk the library's roots live on, the scan directory's first."""

    disks = LibraryDiskSerializer(many=True)
