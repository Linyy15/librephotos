"""Reading and reporting a video's stored position (1.6.0.33)."""

from __future__ import annotations

import uuid

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from api.drf.params import parse_body
from api.drf.request_user import request_user
from api.models.photo import Photo
from api.models.playback import PhotoPlayback
from api.models.user import User
from api.serializers.playback import PhotoPlaybackRequest, PhotoPlaybackResponse

EMPTY = {"position_seconds": 0.0, "duration_seconds": 0.0, "updated_at": None}


def photo_of(user: User, photo_id: uuid.UUID) -> Photo:
    """The video as this user may see it; another user's video does not exist."""
    photo = Photo.visible.visible_to(user).filter(pk=photo_id).first()
    if photo is None:
        raise NotFound("photo not found")
    return photo


class PhotoPlaybackView(APIView):
    """Your place in one video: read it when it opens, report it while it plays.

    One row per user and video, so the phone and the computer both read the
    same position; the newest report wins.
    """

    permission_classes = (IsAuthenticated,)

    @extend_schema(responses=PhotoPlaybackResponse)
    def get(self, request: Request, photo_id: uuid.UUID) -> Response:
        user = request_user(request)
        photo = photo_of(user, photo_id)
        playback = PhotoPlayback.objects.owned_by(user).filter(photo=photo).first()
        if playback is None:
            return Response(PhotoPlaybackResponse(EMPTY).data)
        return Response(PhotoPlaybackResponse(playback).data)

    @extend_schema(request=PhotoPlaybackRequest, responses=PhotoPlaybackResponse)
    def put(self, request: Request, photo_id: uuid.UUID) -> Response:
        user = request_user(request)
        photo = photo_of(user, photo_id)
        data = parse_body(request, PhotoPlaybackRequest)
        playback, _ = PhotoPlayback.objects.update_or_create(
            owner=user,
            photo=photo,
            defaults={
                "position_seconds": data["position_seconds"],
                "duration_seconds": data["duration_seconds"],
            },
        )
        return Response(PhotoPlaybackResponse(playback).data)
