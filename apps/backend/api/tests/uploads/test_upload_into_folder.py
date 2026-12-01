"""Uploading into a folder the person picks (1.6.0.51).

The chunked upload lands in ``<upload root>/<device>`` by default; with a
``folder`` it lands in ``<upload root>/<folder>``. A folder name that could climb
out (empty, ".", "..", or one the sanitiser empties) falls back to the device
folder: the upload still works, it just is not filed where it asked.
"""

import hashlib
import io
import json
import os
import tempfile
from unittest.mock import patch

from django.test import TestCase
from rest_framework_simplejwt.tokens import AccessToken

from api.tests.utils import ONE_PIXEL_PNG, create_test_photo, create_test_user

UPLOAD_URL = "/api/upload/"
COMPLETE_URL = "/api/upload/complete/"


def bearer(user):
    return {"HTTP_AUTHORIZATION": f"Bearer {AccessToken.for_user(user)}"}


class UploadIntoFolderTest(TestCase):
    def setUp(self):
        self.scan_dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.scan_dir.cleanup)
        self.user = create_test_user(scan_directory=self.scan_dir.name)
        self.payload = ONE_PIXEL_PNG
        self.md5 = hashlib.md5(self.payload).hexdigest()

        patch("api.views.upload.is_valid_media", return_value=True).start()
        patch(
            "api.views.upload.create_new_image",
            return_value=create_test_photo(owner=self.user),
        ).start()
        patch("api.views.upload.enqueue_task").start()
        self.addCleanup(patch.stopall)

    def upload(self, filename: str, folder: str | None) -> None:
        end = len(self.payload) - 1
        staged = self.client.post(
            UPLOAD_URL,
            {"file": io.BytesIO(self.payload)},
            HTTP_CONTENT_RANGE=f"bytes 0-{end}/{len(self.payload)}",
            **bearer(self.user),
        )
        self.assertEqual(200, staged.status_code, staged.content)
        upload_id = json.loads(staged.content)["upload_id"]

        form = {"upload_id": upload_id, "md5": self.md5, "filename": filename}
        if folder is not None:
            form["folder"] = folder
        done = self.client.post(COMPLETE_URL, form, **bearer(self.user))
        self.assertEqual(200, done.status_code, done.content[:300])

    def uploads_root(self) -> str:
        return os.path.join(self.scan_dir.name, "uploads")

    def test_a_named_folder_holds_the_upload(self):
        self.upload("beach.png", "2026-06")

        self.assertTrue(
            os.path.isfile(os.path.join(self.uploads_root(), "2026-06", "beach.png"))
        )

    def test_no_folder_keeps_the_device_folder(self):
        self.upload("dog.png", None)

        self.assertTrue(
            os.path.isfile(os.path.join(self.uploads_root(), "web", "dog.png"))
        )

    def test_a_folder_that_could_climb_out_falls_back(self):
        for index, folder in enumerate(("", ".", "..", "../outside")):
            with self.subTest(folder=folder):
                name = f"escape-{index}.png"
                self.upload(name, folder)

                self.assertTrue(
                    os.path.isfile(os.path.join(self.uploads_root(), "web", name))
                )

    def test_a_folder_name_is_reduced_to_one_safe_name(self):
        self.upload("tree.png", "my trip: 2026")

        self.assertTrue(
            os.path.isfile(
                os.path.join(self.uploads_root(), "my_trip_2026", "tree.png")
            )
        )
