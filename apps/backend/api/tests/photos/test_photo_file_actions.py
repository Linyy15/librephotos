"""``POST /api/photos/<id>/reveal/`` and ``/open/`` (1.6.0.51).

The desktop actions are stubbed: the point of these tests is the scoping and the
honest errors, not that Explorer appears on a build machine.
"""

import sys
from pathlib import Path
from unittest import mock

from django.test import TestCase
from rest_framework.test import APIClient

from api.tests.utils import create_test_photo, create_test_user


class PhotoFileActionTestCase(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.photo = create_test_photo(owner=self.user)

    def post(self, action: str, photo_id: str | None = None):
        return self.client.post(
            f"/api/photos/{photo_id or self.photo.id}/{action}/", {}, format="json"
        )

    def test_reveal_opens_the_file_manager_on_windows(self):
        with (
            mock.patch.object(sys, "platform", "win32"),
            mock.patch("api.runtime.binaries.reveal_in_file_manager") as reveal,
        ):
            response = self.post("reveal")

        self.assertEqual(200, response.status_code)
        self.assertEqual({"status": "opened"}, response.json())
        reveal.assert_called_once_with(self.photo.main_file.path)

    def test_open_hands_the_file_to_the_default_app(self):
        with (
            mock.patch.object(sys, "platform", "win32"),
            mock.patch("api.runtime.binaries.open_with_default_app") as open_file,
        ):
            response = self.post("open")

        self.assertEqual(200, response.status_code)
        open_file.assert_called_once_with(self.photo.main_file.path)

    def test_off_windows_it_says_so(self):
        with mock.patch.object(sys, "platform", "linux"):
            response = self.post("reveal")

        self.assertEqual(400, response.status_code)
        self.assertIn("Windows", response.json()["errors"][0]["message"])

    def test_another_users_photo_is_not_found(self):
        other = create_test_user()
        theirs = create_test_photo(owner=other)

        response = self.post("reveal", str(theirs.id))

        self.assertEqual(404, response.status_code)

    def test_a_photo_whose_file_is_gone_says_so(self):
        Path(self.photo.main_file.path).unlink()
        with mock.patch.object(sys, "platform", "win32"):
            response = self.post("reveal")

        self.assertEqual(400, response.status_code)
        self.assertIn("not on disk", response.json()["errors"][0]["message"])

    def test_anonymous_is_refused(self):
        response = APIClient().post(
            f"/api/photos/{self.photo.id}/reveal/", {}, format="json"
        )

        self.assertEqual(401, response.status_code)
