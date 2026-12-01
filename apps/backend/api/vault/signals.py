"""Deleting a vault row deletes its file, once the transaction commits.

A file removal must not happen inside the transaction that deletes the row: a
rollback would leave the row pointing at nothing. ``transaction.on_commit``
keeps the two in the same order the library's own file clean-up uses.
"""

from __future__ import annotations

from collections.abc import Callable

from django.db import transaction
from django.db.models import Model
from django.db.models.signals import post_delete

from api.vault import storage
from api.vault.models import VaultItem, VaultSpace


def _remove_item_file(sender: object, instance: VaultItem, **kwargs: object) -> None:
    transaction.on_commit(lambda: storage.delete_item(instance))


def _remove_owner_vault(sender: object, instance: VaultSpace, **kwargs: object) -> None:
    owner_id: int = instance.user_id
    transaction.on_commit(lambda: storage.delete_owner_vault(owner_id))


def register() -> None:
    """Connect the receivers once; ``api/apps.py`` calls this at start-up."""
    receivers: list[tuple[type[Model], str, Callable[..., None]]] = [
        (VaultItem, "api.vault.signals.remove_item_file", _remove_item_file),
        (VaultSpace, "api.vault.signals.remove_owner_vault", _remove_owner_vault),
    ]
    for model, dispatch_uid, receiver in receivers:
        post_delete.connect(
            receiver, sender=model, dispatch_uid=dispatch_uid, weak=False
        )
