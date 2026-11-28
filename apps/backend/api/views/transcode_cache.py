"""The transcode cache, as the settings page sees it (1.6.0.39).

A conversion's disk copy is the difference between a video that plays start to
finish and one that can be scrubbed. It is bounded twice (a size limit and a
free-space reserve) and evicted least-recently-used, which is invisible on its
own: nothing in the UI said the cache existed, how much it held, or how to get
the space back. These two methods say it and reclaim it.
"""

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from api.serializers.transcode_cache import (
    TranscodeCacheClearedSerializer,
    TranscodeCacheSerializer,
)
from api.video import transcode_cache


class TranscodeCacheView(APIView):
    """GET: what the cache holds. DELETE: empty it; the videos stay."""

    permission_classes = (IsAuthenticated,)

    @extend_schema(responses=TranscodeCacheSerializer)
    def get(self, request: Request) -> Response:
        return Response(transcode_cache.stats())

    # DELETE defaults to a 204 with no body in DRF; this one answers what it freed.
    @extend_schema(request=None, responses={200: TranscodeCacheClearedSerializer})
    def delete(self, request: Request) -> Response:
        return Response(transcode_cache.clear())
