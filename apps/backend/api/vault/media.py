"""Signed media addresses for the private space.

``<img>`` and ``<video>`` cannot send the ``X-Vault-Token`` header, and
downloading a whole video into memory to show it is what made the grid unusable
(1.6.0.25's rework plan, option A). The server therefore hands the client a
signed address per item instead: the signature names the item, its owner and
what it is for (the file or its thumbnail), and expires. The media views accept
either the header grant or such a signature, so playback streams with byte
ranges and no token is ever put in a header by the browser.

A signature is bound to the item id and the owner id, so it cannot be moved to
another item or another account, and ``kind`` keeps a thumbnail's signature from
fetching the whole file.
"""

from __future__ import annotations

from urllib.parse import quote

from django.core import signing
from django.core.signing import BadSignature

from api.vault.models import VaultItem

#: Signs one item's media address; changing it invalidates every link handed out.
SALT = "vault-media"
#: How long a signed address works. Long enough to open a viewer and seek a
#: video, short enough that a copied URL is not a permanent key.
MAX_AGE_SECONDS = 30 * 60

FILE = "file"
THUMB = "thumb"


def signature(item: VaultItem, kind: str) -> str:
    return signing.dumps(
        {"item": item.pk, "user": item.owner_id, "kind": kind},
        salt=SALT,
        compress=True,
    )


def verify(value: str, kind: str) -> tuple[int, int] | None:
    """``(item id, owner id)`` for a valid signature of ``kind``, else None."""
    try:
        data = signing.loads(value, salt=SALT, max_age=MAX_AGE_SECONDS)
    except BadSignature:
        return None
    if not isinstance(data, dict):
        return None
    item_id = data.get("item")
    owner_id = data.get("user")
    if data.get("kind") != kind:
        return None
    if not isinstance(item_id, int) or not isinstance(owner_id, int):
        return None
    return item_id, owner_id


def media_url(item: VaultItem, kind: str) -> str:
    """The address of ``item``'s file or thumbnail, relative to the server."""
    suffix = "file" if kind == FILE else "thumb"
    return f"/api/vault/items/{item.pk}/{suffix}/?sig={quote(signature(item, kind))}"
