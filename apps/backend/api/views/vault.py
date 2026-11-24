"""The private space's HTTP surface.

Every handler after the status and passphrase ones requires an unlock grant
(``X-Vault-Token``) whose owner, passphrase and expiry are checked on the
request itself; nothing here accepts a photo id, an album id of the ordinary
library, or a client-supplied path. The error for a locked space is the same
403 whether or not a passphrase exists, so the endpoint does not confirm one.
"""

from __future__ import annotations

import os
from typing import Any

from django.db.models import Count
from django.http import HttpResponseBase
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from api.accounts.throttling import VaultUnlockThrottle
from api.drf.pagination import PAGE_PARAMETERS, PaginatedViewMixin
from api.drf.params import parse_body
from api.drf.request_user import request_user
from api.mime import VIDEO_EXTENSIONS, extension
from api.models.user import User
from api.serializers.vault import (
    VaultAlbumPageResponse,
    VaultAlbumRequest,
    VaultAlbumResponse,
    VaultItemPageResponse,
    VaultItemResponse,
    VaultSetPassphraseRequest,
    VaultStatusResponse,
    VaultUnlockRequest,
    VaultUnlockResponse,
    VaultUploadResponse,
)
from api.vault import storage, unlock
from api.vault.models import VaultAlbum, VaultItem

VAULT_TOKEN = OpenApiParameter(
    "X-Vault-Token",
    OpenApiTypes.STR,
    OpenApiParameter.HEADER,
    required=False,
    description="The grant from /api/vault/unlock/.",
)
MAX_UPLOAD_BYTES = 4 * 1024 * 1024 * 1024


def token_of(request: Request) -> str | None:
    return request.headers.get("X-Vault-Token")


def album_of(user: User, album_id: int) -> VaultAlbum:
    album = VaultAlbum.objects.owned_by(user).filter(pk=album_id).first()
    if album is None:
        raise NotFound("album not found")
    return album


def item_of(user: User, item_id: int) -> VaultItem:
    item = VaultItem.objects.owned_by(user).filter(pk=item_id).first()
    if item is None:
        raise NotFound("item not found")
    return item


def album_payload(album: VaultAlbum, item_count: int) -> dict[str, Any]:
    return {
        "id": album.pk,
        "title": album.title,
        "item_count": item_count,
        "created_at": album.created_at,
    }


def item_payload(item: VaultItem) -> dict[str, Any]:
    return {
        "id": item.pk,
        "album_id": item.album_id,
        "name": item.name,
        "media_type": item.media_type,
        "size": item.size,
        "created_at": item.created_at,
    }


class VaultStatusView(APIView):
    permission_classes = (IsAuthenticated,)

    @extend_schema(parameters=[VAULT_TOKEN], responses=VaultStatusResponse)
    def get(self, request: Request) -> Response:
        user = request_user(request)
        space = unlock.space_for(user)
        return Response(
            {
                "has_passphrase": space.has_passphrase,
                "unlocked": space.has_passphrase
                and unlock.grant_valid(space, token_of(request)),
                "expires_at": space.grant_expires_at if space.grant_active() else None,
            }
        )


class VaultPassphraseView(APIView):
    permission_classes = (IsAuthenticated,)

    @extend_schema(request=VaultSetPassphraseRequest, responses=VaultStatusResponse)
    def post(self, request: Request) -> Response:
        user = request_user(request)
        data = parse_body(request, VaultSetPassphraseRequest)
        space = unlock.space_for(user)
        if space.has_passphrase and not space.passphrase_matches(
            data.get("current_passphrase") or ""
        ):
            raise PermissionDenied(
                "The current passphrase is wrong.", code="vault_passphrase_wrong"
            )
        space.set_passphrase(data["passphrase"])
        space.clear_grant()
        return Response(
            {"has_passphrase": True, "unlocked": False, "expires_at": None},
            status=status.HTTP_200_OK,
        )


class VaultUnlockView(APIView):
    permission_classes = (IsAuthenticated,)
    throttle_classes = (VaultUnlockThrottle,)

    @extend_schema(request=VaultUnlockRequest, responses=VaultUnlockResponse)
    def post(self, request: Request) -> Response:
        user = request_user(request)
        data = parse_body(request, VaultUnlockRequest)
        space = unlock.space_for(user)
        if space.is_locked_out:
            raise PermissionDenied(
                "Too many wrong attempts; try again later.",
                code="vault_locked_out",
            )
        if not space.passphrase_matches(data["passphrase"]):
            unlock.record_failure(space)
            raise PermissionDenied(
                "The passphrase is wrong.", code="vault_passphrase_wrong"
            )
        token = unlock.issue_grant(space)
        return Response(
            {
                "token": token,
                "expires_at": space.grant_expires_at,
                "unlocked": True,
            }
        )


class VaultLockView(APIView):
    permission_classes = (IsAuthenticated,)

    @extend_schema(request=None, responses={204: None})
    def post(self, request: Request) -> Response:
        space = unlock.space_for(request_user(request))
        space.clear_grant()
        return Response(status=status.HTTP_204_NO_CONTENT)


class VaultAlbumView(PaginatedViewMixin, APIView):
    permission_classes = (IsAuthenticated,)

    @extend_schema(
        parameters=[VAULT_TOKEN, *PAGE_PARAMETERS], responses=VaultAlbumPageResponse
    )
    def get(self, request: Request) -> Response:
        user = request_user(request)
        unlock.require_unlocked(user, token_of(request))
        albums = list(VaultAlbum.objects.owned_by(user).all())
        counts = {
            row["album_id"]: row["total"]
            for row in VaultItem.objects.owned_by(user)
            .values("album_id")
            .annotate(total=Count("id"))
        }
        payloads = [album_payload(album, counts.get(album.pk, 0)) for album in albums]
        page = self.paginate_queryset(payloads)
        serialized = VaultAlbumResponse(page, many=True).data
        return self.get_paginated_response(serialized)

    @extend_schema(request=VaultAlbumRequest, responses={201: VaultAlbumResponse})
    def post(self, request: Request) -> Response:
        user = request_user(request)
        unlock.require_unlocked(user, token_of(request))
        data = parse_body(request, VaultAlbumRequest)
        album = VaultAlbum.objects.create(owner=user, title=data["title"])
        return Response(album_payload(album, 0), status=status.HTTP_201_CREATED)


class VaultAlbumItemsView(PaginatedViewMixin, APIView):
    permission_classes = (IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser)

    @extend_schema(
        parameters=[VAULT_TOKEN, *PAGE_PARAMETERS], responses=VaultItemPageResponse
    )
    def get(self, request: Request, album_id: int) -> Response:
        user = request_user(request)
        unlock.require_unlocked(user, token_of(request))
        album = album_of(user, album_id)
        items = (
            VaultItem.objects.owned_by(user)
            .filter(album=album)
            .order_by("-created_at", "-id")
        )
        page = self.paginate_queryset(items)
        serialized = VaultItemResponse(
            [item_payload(item) for item in page], many=True
        ).data
        return self.get_paginated_response(serialized)

    @extend_schema(
        request=inline_serializer(
            name="VaultUploadRequest",
            fields={"file": serializers.FileField()},
        ),
        responses={201: VaultUploadResponse},
    )
    def post(self, request: Request, album_id: int) -> Response:
        user = request_user(request)
        unlock.require_unlocked(user, token_of(request))
        album = album_of(user, album_id)
        upload = request.FILES.get("file")
        if upload is None:
            raise ValidationError({"file": "Attach a file."})
        if upload.size <= 0 or upload.size > MAX_UPLOAD_BYTES:
            raise ValidationError({"file": "The file is empty or too large."})
        name = os.path.basename(upload.name or "item")
        media_type = (
            VaultItem.VIDEO if extension(name) in VIDEO_EXTENSIONS else VaultItem.PHOTO
        )
        item = VaultItem.objects.create(
            album=album,
            owner=user,
            name=name[:255],
            media_type=media_type,
            size=upload.size,
        )
        try:
            written = storage.write_item(
                user.pk, item.stored_name, [chunk for chunk in upload.chunks()]
            )
        except OSError as error:
            item.delete()
            raise ValidationError({"file": "The file could not be stored."}) from error
        item.size = written
        item.save(update_fields=["size"])
        return Response({"item": item_payload(item)}, status=status.HTTP_201_CREATED)


class VaultItemFileView(APIView):
    permission_classes = (IsAuthenticated,)

    @extend_schema(
        parameters=[VAULT_TOKEN],
        responses={(200, "application/octet-stream"): OpenApiTypes.BINARY},
    )
    def get(self, request: Request, item_id: int) -> HttpResponseBase:
        user = request_user(request)
        unlock.require_unlocked(user, token_of(request))
        item = item_of(user, item_id)
        try:
            handle = storage.item_open(item)
        except OSError as error:
            raise NotFound("file not found") from error
        from api.serving.http_range import file_size, ranged_response

        response = ranged_response(
            handle,
            file_size(handle),
            request.headers.get("Range"),
            "video/mp4" if item.media_type == VaultItem.VIDEO else "image/jpeg",
        )
        response["Cache-Control"] = "no-store"
        return response
