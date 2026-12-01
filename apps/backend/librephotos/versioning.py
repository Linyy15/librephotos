"""The local fork's version scheme (1.6.0.22).

Official releases are ``X.Y.Z``. This fork builds ``X.Y.Z.N`` on top of one of
them, and the official semver parser rejects the four-segment form on purpose:
an official release zip would replace every local change (the Chinese strings,
LAN sharing, the ``check`` command), so the download-and-restart update path
stays off for local builds. The tray and the Admin page then say "local build"
instead of "development build", so a disabled check reads as a decision rather
than a bug.

Kept Django-free so the ``check`` console command and the API can both use it.
"""

from __future__ import annotations

import re

# X.Y.Z.N, the local fork's releases (1.6.0.21, 1.6.0.30, ...). Official
# versions have three parts; "dev" and "" are source runs, not builds.
LOCAL_BUILD = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$")


def is_local_build(version: str | None) -> bool:
    """Whether ``version`` is a local fork release (``X.Y.Z.N``)."""
    return version is not None and bool(LOCAL_BUILD.fullmatch(version.strip()))
