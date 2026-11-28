"""Answers of the desktop file actions (``api/views/photo_files.py``)."""

from rest_framework import serializers


class LocalFileActionResponse(serializers.Serializer[None]):
    """The desktop was asked to show or open the file."""

    status = serializers.CharField(help_text='Always "opened"')
