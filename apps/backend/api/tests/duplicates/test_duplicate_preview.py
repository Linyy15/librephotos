"""``POST /api/duplicates/preview/`` (1.6.0.52): what a threshold would find.

Nothing is written: the point is to answer before the library changes.
"""

from django.test import TestCase
from rest_framework.test import APIClient

from api.tests.utils import create_test_photo, create_test_user


class DuplicatePreviewTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def photo(self, phash: str):
        photo = create_test_photo(owner=self.user)
        photo.perceptual_hash = phash
        photo.save(update_fields=["perceptual_hash"])
        return photo

    def preview(self, threshold: int) -> dict:
        response = self.client.post(
            "/api/duplicates/preview/", {"visual_threshold": threshold}, format="json"
        )
        self.assertEqual(200, response.status_code, response.content[:200])
        return response.json()

    def test_identical_hashes_are_one_group_at_a_strict_threshold(self):
        self.photo("a" * 16)
        self.photo("a" * 16)

        body = self.preview(0)

        self.assertEqual({"groups": 1, "photos": 2}, body)

    def test_a_loose_threshold_finds_more_than_a_strict_one(self):
        self.photo("0000000000000000")
        self.photo("000000000000000f")  # 4 bits apart
        self.photo("00000000000000ff")  # 8 bits from the first

        self.assertEqual(0, self.preview(2)["groups"])
        self.assertEqual(1, self.preview(8)["groups"])

    def test_nothing_is_written(self):
        from api.models.duplicate import Duplicate

        self.photo("b" * 16)
        self.photo("b" * 16)

        self.preview(0)

        self.assertEqual(0, Duplicate.objects.filter(owner=self.user).count())

    def test_anonymous_is_refused(self):
        response = APIClient().post(
            "/api/duplicates/preview/", {"visual_threshold": 4}, format="json"
        )

        self.assertEqual(401, response.status_code)
