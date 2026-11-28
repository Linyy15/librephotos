"""Showing a photo's file in the desktop's own tools (1.6.0.51).

This build runs on the same Windows machine as the person using it, so Explorer
and the default video player are one call away. Two actions, both owner-scoped:

- reveal: open Explorer with the file selected;
- open: hand the file to whatever Windows opens it with.

They act on the *server's* desktop, which is the point: the library lives there.
Anything that is not Windows, or a photo without a file, answers a plain error
instead of pretending.
"""

from __future__ import annotations

import sys
import uuid
from pathlib import Path

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from api.drf.request_user import request_user
from api.models import Photo, User
from api.runtime import binaries
from api.serializers.files import LocalFileActionResponse


def _file_of(user: User, photo_id: uuid.UUID) -> Path:
    """The main file of a photo the user owns, or a 404 naming the reason."""
    photo = (
        Photo.objects.owned_by(user)
        .filter(pk=photo_id)
        .select_related("main_file")
        .first()
    )
    if photo is None:
        raise NotFound("photo not found")
    if photo.main_file is None:
        raise ValidationError("this photo has no file left")
    path = Path(photo.main_file.path)
    if not path.is_file():
        raise ValidationError("the file is not on disk any more")
    return path


def _require_windows() -> None:
    if sys.platform != "win32":
        raise ValidationError(
            "opening files on the desktop is only available on Windows"
        )


class PhotoRevealView(APIView):
    """Open Explorer at the photo's file, with the file selected."""

    permission_classes = (IsAuthenticated,)

    @extend_schema(request=None, responses=LocalFileActionResponse)
    def post(self, request: Request, photo_id: uuid.UUID) -> Response:
        _require_windows()
        path = _file_of(request_user(request), photo_id)
        binaries.reveal_in_file_manager(str(path))
        return Response({"status": "opened"})


class PhotoOpenExternallyView(APIView):
    """Open the photo with the program the desktop associates with its type."""

    permission_classes = (IsAuthenticated,)

    @extend_schema(request=None, responses=LocalFileActionResponse)
    def post(self, request: Request, photo_id: uuid.UUID) -> Response:
        _require_windows()
        path = _file_of(request_user(request), photo_id)
        binaries.open_with_default_app(str(path))
        return Response({"status": "opened"})
