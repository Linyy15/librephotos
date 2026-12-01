"""Passphrase checks and unlock grants.

A passphrase is hashed with Django's password hashers, never stored or logged in
clear. Unlocking issues a random token that the client sends back in the
``X-Vault-Token`` header; only its SHA-256 is stored, with an expiry, so a
database copy does not hand out access. Failed attempts back off per account.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import timedelta

from django.utils import timezone
from rest_framework.exceptions import PermissionDenied

from api.models.user import User
from api.vault.models import VaultSpace

GRANT_TTL = timedelta(minutes=30)
MAX_FAILED_ATTEMPTS = 5
LOCKOUT = timedelta(minutes=5)
MIN_PASSPHRASE_LENGTH = 8


def space_for(user: User) -> VaultSpace:
    space, _ = VaultSpace.objects.get_or_create(user=user)
    return space


def digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def issue_grant(space: VaultSpace) -> str:
    token = secrets.token_urlsafe(32)
    space.grant_hash = digest(token)
    space.grant_expires_at = timezone.now() + GRANT_TTL
    space.failed_attempts = 0
    space.locked_until = None
    space.save(
        update_fields=[
            "grant_hash",
            "grant_expires_at",
            "failed_attempts",
            "locked_until",
        ]
    )
    return token


def grant_valid(space: VaultSpace, token: str | None) -> bool:
    if not token or not space.grant_active():
        return False
    return hmac.compare_digest(space.grant_hash, digest(token))


def require_unlocked(user: User, token: str | None) -> VaultSpace:
    """The user's space, or a 403 that does not say whether it exists."""
    space = VaultSpace.objects.for_user(user).first()
    if space is None or not space.has_passphrase:
        raise PermissionDenied("The private space is locked.", code="vault_locked")
    if not grant_valid(space, token):
        raise PermissionDenied("The private space is locked.", code="vault_locked")
    return space


def record_failure(space: VaultSpace) -> None:
    space.failed_attempts += 1
    if space.failed_attempts >= MAX_FAILED_ATTEMPTS:
        space.locked_until = timezone.now() + LOCKOUT
        space.failed_attempts = 0
    space.save(update_fields=["failed_attempts", "locked_until"])
