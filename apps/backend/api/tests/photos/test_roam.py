"""``GET /api/photos/roam/`` (1.6.0.77): five at random, and the next five are new ones."""

from django.test import TestCase
from rest_framework.test import APIClient

from api.tests.utils import create_test_photo, create_test_user


class RoamTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def roam(self, params: dict[str, object] | None = None) -> list[dict]:
        response = self.client.get("/api/photos/roam/", params or {})
        self.assertEqual(200, response.status_code, response.content[:200])
        return response.json()

    def test_it_draws_five_by_default(self):
        for _ in range(8):
            create_test_photo(owner=self.user)

        self.assertEqual(5, len(self.roam()))

    def test_a_bigger_count_is_clamped_to_the_library(self):
        for _ in range(3):
            create_test_photo(owner=self.user)

        self.assertEqual(3, len(self.roam({"count": 20})))

    def test_videos_only_draws_only_videos(self):
        video = create_test_photo(owner=self.user, video=True)
        create_test_photo(owner=self.user)

        drawn = self.roam({"videos_only": "true", "count": 20})

        self.assertEqual([str(video.pk)], [row["id"] for row in drawn])

    def test_excluded_ids_do_not_come_back(self):
        photos = [create_test_photo(owner=self.user) for _ in range(4)]
        excluded = [str(photo.pk) for photo in photos[:3]]

        drawn = self.roam({"count": 20, "exclude": excluded})

        self.assertEqual([str(photos[3].pk)], [row["id"] for row in drawn])

    def test_another_users_photos_are_not_drawn(self):
        create_test_photo(owner=create_test_user())

        self.assertEqual([], self.roam())

    def test_anonymous_is_refused(self):
        self.assertEqual(401, APIClient().get("/api/photos/roam/").status_code)
