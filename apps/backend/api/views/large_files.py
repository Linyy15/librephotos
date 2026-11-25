"""The Largest files view: the library's photos ordered by size, length or date.

Sizes come from each photo's files, aggregated in the database, so a page costs
the same whether the library holds a hundred rows or a million. Only the
requester's own, visible photos are listed; a vault item is not a ``Photo`` at
all and can never appear here.
"""

from __future__ import annotations

from typing import Any

from django.db.models import F
from django.db.models.functions import Coalesce
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from api.drf.pagination import PAGE_PARAMETERS, PaginatedViewMixin
from api.drf.params import QueryFlagField, parse_query
from api.drf.request_user import request_user
from api.models.photo import Photo


class LargeFilesQuery(serializers.Serializer[Any]):
    """What the view orders and filters by; paging is the paginator's."""

    order = serializers.ChoiceField(
        choices=["size", "video_length", "exif_timestamp"],
        required=False,
        default="size",
        help_text="What the list is ordered by.",
    )
    desc = QueryFlagField(
        false_values={"false", "0", "no", "off"},
        help_text="Largest, longest or newest first; on unless spelled off.",
    )
    videos_only = QueryFlagField(
        true_values={"true", "1", "yes", "on"},
        help_text="List videos only.",
    )


class LargeFileSerializer(serializers.Serializer[Any]):
    id = serializers.UUIDField()
    image_hash = serializers.CharField()
    name = serializers.CharField()
    size = serializers.IntegerField(allow_null=True)
    video = serializers.BooleanField()
    video_length = serializers.FloatField(allow_null=True)
    exif_timestamp = serializers.DateTimeField(allow_null=True)
    # The time the view shows and orders by: the capture time, else the file's
    # own modification time, else when it was imported (1.6.0.24).
    time = serializers.DateTimeField(allow_null=True)
    time_source = serializers.CharField()


class LargeFilePageSerializer(serializers.Serializer[Any]):
    count = serializers.IntegerField()
    next = serializers.CharField(allow_null=True)
    previous = serializers.CharField(allow_null=True)
    results = LargeFileSerializer(many=True)
    page = serializers.IntegerField()
    page_size = serializers.IntegerField()
    num_pages = serializers.IntegerField()


def _display_name(path: str) -> str:
    """The file's own name, whichever separator the library stored."""
    return path.replace("\\", "/").rsplit("/", 1)[-1]


def _effective_time(photo: Photo) -> tuple[object, str]:
    """When it was taken, else when the file changed, else when it came in."""
    if photo.exif_timestamp is not None:
        return photo.exif_timestamp, "exif"
    if photo.file_modified is not None:
        return photo.file_modified, "modified"
    return photo.added_on, "added"


def _row(photo: Photo, size: int) -> dict[str, object]:
    main_file = photo.main_file
    time, time_source = _effective_time(photo)
    return {
        "id": photo.pk,
        "image_hash": photo.image_hash,
        "name": _display_name(main_file.path) if main_file is not None else "",
        "size": size,
        "video": bool(photo.video),
        "video_length": float(photo.video_length) if photo.video_length else None,
        "exif_timestamp": photo.exif_timestamp,
        "time": time,
        "time_source": time_source,
    }


class LargeFilesView(PaginatedViewMixin, APIView):
    """The requester's photos, ordered by file size, video length or date taken."""

    permission_classes = (IsAuthenticated,)

    @extend_schema(
        parameters=[LargeFilesQuery, *PAGE_PARAMETERS],
        responses=LargeFilePageSerializer,
    )
    def get(self, request: Request, format: str | None = None) -> Response:
        user = request_user(request)
        params = parse_query(request, LargeFilesQuery)
        photos = (
            Photo.objects.owned_by(user)
            .filter(removed=False, in_trashcan=False)
            .select_related("main_file")
            .annotate(size_bytes=F("main_file__size"))
            # One time to order by, whichever source it comes from: a video
            # without an EXIF date sorts by its file's modification time
            # instead of dropping to the end (1.6.0.24).
            .annotate(
                time_by=Coalesce("exif_timestamp", "file_modified", "added_on")
            )
        )
        if params["videos_only"]:
            photos = photos.filter(video=True)

        descending = bool(params["desc"])
        order = params["order"]
        if order == "size":
            key = "size_bytes"
        elif order == "video_length":
            key = "video_length"
        else:
            key = "time_by"
        # Rows without a value go last either way, so a photo with no date does
        # not head a "newest first" list.
        ordering = (
            F(key).desc(nulls_last=True) if descending else F(key).asc(nulls_last=True)
        )
        photos = photos.order_by(ordering, "-added_on", "pk").distinct()

        page = self.paginate_queryset(photos)
        rows = [
            _row(photo, int(getattr(photo, "size_bytes", 0) or 0)) for photo in page
        ]
        return self.get_paginated_response(LargeFileSerializer(rows, many=True).data)
