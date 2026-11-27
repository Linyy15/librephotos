"""A video's stored position (1.6.0.33): read it, report it, and keep it private."""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APIClient

from api.models.playback import PhotoPlayback
from api.tests.utils import create_test_photo, create_test_playback, create_test_user


class PhotoPlaybackTest(TestCase):
    def setUp(self) -> None:
        self.user = create_test_user()
        self.other = create_test_user()
        self.photo = create_test_photo(owner=self.user, video=True)
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.url = f"/api/photos/{self.photo.pk}/playback/"

    def test_a_video_not_played_yet_has_no_position(self) -> None:
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["position_seconds"], 0)
        self.assertIsNone(response.json()["updated_at"])

    def test_a_position_is_stored_and_read_back(self) -> None:
        response = self.client.put(
            self.url,
            {"position_seconds": 754.5, "duration_seconds": 2710},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["position_seconds"], 754.5)

        read = self.client.get(self.url)
        self.assertEqual(read.json()["position_seconds"], 754.5)
        self.assertEqual(read.json()["duration_seconds"], 2710)

    def test_reporting_again_updates_the_one_row(self) -> None:
        for position in (10, 20, 30):
            self.client.put(
                self.url,
                {"position_seconds": position, "duration_seconds": 100},
                format="json",
            )
        self.assertEqual(PhotoPlayback.objects.filter(owner=self.user).count(), 1)
        self.assertEqual(
            PhotoPlayback.objects.get(owner=self.user).position_seconds, 30
        )

    def test_another_user_keeps_their_own_row(self) -> None:
        """Two users watching the same video each keep their own place."""
        self.client.put(
            self.url,
            {"position_seconds": 42, "duration_seconds": 100},
            format="json",
        )
        self.client.force_authenticate(self.other)
        create_test_playback(self.other, self.photo, position=7, duration=100)

        self.assertEqual(
            PhotoPlayback.objects.get(owner=self.user).position_seconds, 42
        )
        self.assertEqual(
            PhotoPlayback.objects.get(owner=self.other).position_seconds, 7
        )

    def test_another_user_s_video_is_not_found(self) -> None:
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(self.url).status_code, 404)
        self.assertEqual(
            self.client.put(
                self.url,
                {"position_seconds": 1, "duration_seconds": 2},
                format="json",
            ).status_code,
            404,
        )

    def test_a_negative_position_is_refused(self) -> None:
        response = self.client.put(
            self.url,
            {"position_seconds": -1, "duration_seconds": 100},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_anonymous_cannot_read_it(self) -> None:
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get(self.url).status_code, 401)
