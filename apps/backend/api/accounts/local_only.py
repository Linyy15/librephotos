"""Refuse public callers when the library is meant for home and the tunnel (1.6.0.83).

There is no second factor in this build, so a port forwarded to the internet is a password
guess away from every photo. With ``ACCESS_LOCAL_ONLY`` on, only the machine itself (loopback),
its home network and the overlay network (100.64.0.0/10: Tailscale, WireGuard) are answered;
anything else gets a 403 that says what to do. Off by default: an install behind a tunnel or a
proxy keeps working exactly as before until someone turns it on.
"""

from __future__ import annotations

import ipaddress
from collections.abc import Callable

from django.http import HttpRequest, HttpResponse, JsonResponse

#: Answered even with the gate on: a probe must be able to tell the server is alive.
ALWAYS_ANSWERED = ("/api/healthz",)

TUNNEL = ipaddress.ip_network("100.64.0.0/10")


def client_ip(request: HttpRequest) -> str:
    """The address the request came from, as the socket saw it."""
    return request.META.get("REMOTE_ADDR", "")


def is_home_address(address: str) -> bool:
    """Whether ``address`` is loopback, private (the LAN) or an overlay (tunnel) address."""
    try:
        parsed = ipaddress.ip_address(address)
    except ValueError:
        return False
    return parsed.is_loopback or parsed.is_private or parsed in TUNNEL


class LocalOnlyGate:
    """Middleware: with ``ACCESS_LOCAL_ONLY`` on, answer home and tunnel callers only."""

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        if self._refuses(request):
            return JsonResponse(
                {
                    "errors": [
                        {
                            "field": None,
                            "message": (
                                "This library answers only this machine, its home network and its "
                                "tunnel. Turn off 'only home and tunnel' in the site settings, or "
                                "come back through the tunnel."
                            ),
                            "code": "not_home",
                        }
                    ]
                },
                status=403,
            )
        return self.get_response(request)

    def _refuses(self, request: HttpRequest) -> bool:
        # A probe and a caller on this machine or the home network are always
        # answered, so the setting is only read for a caller that could be
        # refused: reading it per request costs a query, and healthz must not.
        if any(request.path.startswith(path) for path in ALWAYS_ANSWERED):
            return False
        if is_home_address(client_ip(request)):
            return False
        # Read per request: the setting can change while the server runs.
        from constance import config

        return bool(getattr(config, "ACCESS_LOCAL_ONLY", False))
