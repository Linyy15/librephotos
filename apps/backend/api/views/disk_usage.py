"""The disks the library lives on: ``GET /api/library/disk-usage/``.

The sidebar's storage card reads this instead of a helper process on the
machine: the numbers are the server's own view of the scan roots, so they
are right wherever the library is, and a disk that is unplugged answers
``available: false`` rather than silence.
"""

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from api.drf.request_user import request_user
from api.photos.disk_usage import library_disk_usage
from api.serializers.disk_usage import LibraryDiskUsageSerializer


class LibraryDiskUsageView(APIView):
    """One row per disk the requester's own library lives on."""

    permission_classes = (IsAuthenticated,)

    @extend_schema(responses=LibraryDiskUsageSerializer)
    def get(self, request: Request, format: str | None = None) -> Response:
        return Response({"disks": library_disk_usage(request_user(request))})
