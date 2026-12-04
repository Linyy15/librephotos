"""Moving library photos into the private space by reference (2026-12-04).

The private space used to take uploads only. These tests cover taking photos out of the library: the
item names the photo's file and copies nothing, the photo leaves the library's lists, and deleting
the item gives the photo back.
"""

from __future__ import annotations

import os

from django.test import TestCase
from rest_framework.test import APIClient

from api.tests.utils import create_test_photo, create_test_user
from api.vault import storage
from api.vault.models import VaultAlbum, VaultItem

IMPORT = "/api/vault/import/"
PASSPHRASE = "correct horse battery"


class VaultImportTest(TestCase):
    def setUp(self) -> None:
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.photo = create_test_photo(owner=self.user)
        self.album = VaultAlbum.objects.create(owner=self.user, title="Private")
        self.client.post(
            "/api/vault/passphrase/", {"passphrase": PASSPHRASE}, format="json"
        )
        unlocked = self.client.post(
            "/api/vault/unlock/", {"passphrase": PASSPHRASE}, format="json"
        )
        self.assertEqual(unlocked.status_code, 200, unlocked.content)
        # The grant travels in the header on every vault call.
        self.client.credentials(HTTP_X_VAULT_TOKEN=unlocked.json()["token"])

    def import_one(self) -> dict:
        response = self.client.post(
            IMPORT,
            {"album_id": self.album.pk, "image_hashes": [self.photo.image_hash]},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def test_the_item_names_the_photos_file_and_copies_nothing(self) -> None:
        path = self.photo.main_file.path
        size_before = os.path.getsize(path)

        result = self.import_one()

        self.assertEqual(result["imported"], 1)
        item = VaultItem.objects.get(album=self.album)
        self.assertEqual(item.photo_id, self.photo.pk)
        self.assertEqual(item.source_path, path)
        self.assertTrue(
            os.path.exists(path), "the file stays where the library found it"
        )
        self.assertEqual(os.path.getsize(path), size_before)
        # Nothing was written into the vault's own directory.
        self.assertFalse(storage.item_path(self.user.pk, item.stored_name).exists())

    def test_the_photo_leaves_the_library(self) -> None:
        self.import_one()

        self.photo.refresh_from_db()
        self.assertTrue(self.photo.out_of_library)
        self.assertTrue(self.photo.hidden)
        self.assertFalse(self.photo.in_trashcan)

    def test_deleting_the_item_gives_the_photo_back(self) -> None:
        self.import_one()
        item = VaultItem.objects.get(album=self.album)

        removed = self.client.delete(f"/api/vault/items/{item.pk}/")

        self.assertEqual(removed.status_code, 204, removed.content)
        self.photo.refresh_from_db()
        self.assertFalse(self.photo.out_of_library)
        self.assertFalse(self.photo.hidden)
        self.assertTrue(os.path.exists(self.photo.main_file.path))

    def test_a_photo_already_in_the_vault_is_skipped(self) -> None:
        self.import_one()

        result = self.import_one()

        self.assertEqual(result["imported"], 0)
        self.assertEqual(result["skipped"], [self.photo.image_hash])
        self.assertEqual(VaultItem.objects.filter(album=self.album).count(), 1)

    def test_only_the_requesters_own_photos_are_taken(self) -> None:
        other = create_test_photo(owner=create_test_user(username="someone-else"))

        response = self.client.post(
            IMPORT,
            {"album_id": self.album.pk, "image_hashes": [other.image_hash]},
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["imported"], 0)
        other.refresh_from_db()
        self.assertFalse(other.out_of_library)

    def test_an_import_without_the_grant_is_refused(self) -> None:
        self.client.credentials()

        response = self.client.post(
            IMPORT,
            {"album_id": self.album.pk, "image_hashes": [self.photo.image_hash]},
            format="json",
        )

        self.assertIn(response.status_code, (401, 403))
        self.photo.refresh_from_db()
        self.assertFalse(self.photo.out_of_library)
