"""Moved out of the library: hidden everywhere, skipped by the scan, one click back (2026-12-02)."""

from __future__ import annotations

import os

from django.test import TestCase
from rest_framework.test import APIClient

from api.models import Photo
from api.tests.utils import create_test_photo, create_test_user

OUT = "/api/library/out-of-library/"
LIST = "/api/library/out-of-library/list/"


class OutOfLibraryTest(TestCase):
    def setUp(self) -> None:
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.photo = create_test_photo(owner=self.user)

    def out(self, out: bool = True) -> dict:
        response = self.client.post(
            OUT, {"image_hashes": [self.photo.image_hash], "out": out}, format="json"
        )
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def test_moving_out_hides_it_from_every_list_and_keeps_the_file(self) -> None:
        path = self.photo.main_file.path

        self.out()

        self.photo.refresh_from_db()
        self.assertTrue(self.photo.out_of_library)
        self.assertIsNotNone(self.photo.out_of_library_at)
        self.assertTrue(self.photo.hidden)
        self.assertTrue(os.path.exists(path), "the file must stay where it is")
        self.assertFalse(
            Photo.objects.shown().filter(image_hash=self.photo.image_hash).exists(),
            "every view that shares photos must skip it",
        )

    def test_the_list_shows_what_was_moved_out_and_putting_it_back_restores_it(
        self,
    ) -> None:
        self.out()

        listed = self.client.get(LIST).json()
        self.assertEqual(
            [row["image_hash"] for row in listed["results"]], [self.photo.image_hash]
        )

        self.out(out=False)
        self.photo.refresh_from_db()
        self.assertFalse(self.photo.out_of_library)
        self.assertFalse(self.photo.hidden)
        self.assertEqual(self.client.get(LIST).json()["count"], 0)
        self.assertTrue(
            Photo.objects.shown().filter(image_hash=self.photo.image_hash).exists()
        )

    def test_a_trashed_photo_leaves_the_trash_when_it_is_moved_out(self) -> None:
        """Out of the library is a place of its own: not the trash as well (2026-12-04)."""
        trashed = self.client.post(
            "/api/photosedit/setdeleted/",
            {"image_hashes": [self.photo.image_hash], "deleted": True},
            format="json",
        )
        self.assertEqual(trashed.status_code, 200, trashed.content)
        self.photo.refresh_from_db()
        self.assertTrue(self.photo.in_trashcan)

        self.out()

        self.photo.refresh_from_db()
        self.assertTrue(self.photo.out_of_library)
        self.assertFalse(
            self.photo.in_trashcan, "it cannot be in the trash and out of the library"
        )
        self.assertIsNone(self.photo.trashed_at)

    def test_another_accounts_photos_are_not_touched(self) -> None:
        other = create_test_photo(owner=create_test_user(username="someone-else"))

        self.out()

        other.refresh_from_db()
        self.assertFalse(other.out_of_library)
        self.assertEqual(
            Photo.objects.filter(out_of_library=True).count(),
            1,
            "only the requester's own photo moved",
        )

    def test_the_scan_does_not_take_it_back(self) -> None:
        from api.directory_watcher.file_handlers import _moved_out_of_library

        path = self.photo.main_file.path
        self.assertFalse(_moved_out_of_library(self.user, path))

        self.out()

        self.assertTrue(_moved_out_of_library(self.user, path))
