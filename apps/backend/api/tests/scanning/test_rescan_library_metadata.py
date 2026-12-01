"""``POST /api/photos/rescan-metadata/`` (1.6.0.58): read every file again.

The same read as the rescan of selected photos, over the whole library: a
library indexed before its videos' QuickTime date and position could be read
fills those fields in without a scan. Nothing else is redone.
"""

import os
import tempfile
import uuid
from unittest import mock

from django.test import TestCase
from rest_framework.response import Response
from rest_framework.test import APIClient

from api.tests.utils import create_test_file, create_test_photo, create_test_user


class RescanLibraryMetadataTest(TestCase):
    """A user with a scan directory on disk and photos whose files are in it."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.scan_dir = os.path.join(tmp.name, "alice")
        os.makedirs(self.scan_dir)
        self.user = create_test_user(scan_directory=self.scan_dir)
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def photo(self, user=None, scan_dir=None):
        owner = user or self.user
        path = os.path.join(scan_dir or self.scan_dir, f"{uuid.uuid4().hex}.jpg")
        main = create_test_file(path, owner, uuid.uuid4().bytes)
        photo = create_test_photo(owner=owner, main_file=main)
        photo.files.add(main)
        return photo

    def rescan(self):
        with mock.patch("api.views.scan_triggers.start_job") as start:
            start.return_value = Response({"job_id": "j1", "job_type": 1})
            response = self.client.post(
                "/api/photos/rescan-metadata/", {}, format="json"
            )
        return response, start

    def test_it_starts_one_scan_over_the_whole_library(self):
        first = self.photo()
        second = self.photo()

        response, start = self.rescan()

        self.assertEqual(200, response.status_code, response.content[:300])
        self.assertEqual(2, response.json()["photo_count"])
        self.assertEqual(2, response.json()["file_count"])
        paths = start.call_args.kwargs["scan_files"]
        self.assertEqual({first.main_file.path, second.main_file.path}, set(paths))
        self.assertTrue(start.call_args.kwargs["force_files"])

    def test_another_users_photos_are_not_read(self):
        other_dir = os.path.join(os.path.dirname(self.scan_dir), "bob")
        os.makedirs(other_dir, exist_ok=True)
        other = create_test_user(scan_directory=other_dir)
        self.photo(user=other, scan_dir=other_dir)

        response, start = self.rescan()

        self.assertEqual(400, response.status_code)
        self.assertEqual("no_files_to_scan", response.json()["errors"][0]["code"])
        start.assert_not_called()

    def test_anonymous_is_refused(self):
        response = APIClient().post("/api/photos/rescan-metadata/", {}, format="json")

        self.assertEqual(401, response.status_code)
