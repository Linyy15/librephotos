"""The private space: per-user, passphrase-gated albums outside the library.

Nothing here is a ``Photo``, an ``AlbumUser`` or a ``File`` row, and nothing
under the vault directory is served by the ordinary media routes. A vault
item reaches a client only through the vault views, which check the owner, the
passphrase unlock grant and the grant's expiry on every request.
"""
