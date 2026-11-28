"""``POST /api/duplicates/auto-resolve/`` (1.6.0.37): the review page's
"resolve selected", which keeps the server's pick in each group."""

from django.test import TestCase
from rest_framework.test import APIClient

from api.models.duplicate import Duplicate
from api.tests.utils import create_test_duplicate, create_test_photo, create_test_user


class AutoResolveDuplicatesTestCase(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def _group(self, photos):
        duplicate = create_test_duplicate(
            owner=self.user, duplicate_type=Duplicate.DuplicateType.VISUAL_DUPLICATE
        )
        for photo in photos:
            photo.duplicates.add(duplicate)
        return duplicate

    def _two_photos(self):
        return create_test_photo(owner=self.user), create_test_photo(owner=self.user)

    def _photo_hashes(self, duplicate):
        return [photo.image_hash for photo in duplicate.photos.all()]

    def test_resolves_a_group_keeping_the_servers_pick(self):
        duplicate = self._group(self._two_photos())
        suggested = duplicate.auto_select_best_photo()
        self.assertIsNotNone(suggested)

        response = self.client.post(
            "/api/duplicates/auto-resolve/",
            {"ids": [str(duplicate.id)]},
            format="json",
        )

        self.assertEqual(200, response.status_code)
        self.assertEqual(1, response.json()["resolved"])
        self.assertEqual(1, response.json()["trashed"])
        duplicate.refresh_from_db()
        self.assertEqual(Duplicate.ReviewStatus.RESOLVED, duplicate.review_status)
        self.assertEqual(suggested.image_hash, duplicate.kept_photo.image_hash)
        trashed = duplicate.photos.exclude(image_hash=suggested.image_hash)
        self.assertTrue(all(photo.in_trashcan for photo in trashed))

    def test_resolves_several_groups_at_once(self):
        first = self._group(self._two_photos())
        second = self._group(self._two_photos())

        response = self.client.post(
            "/api/duplicates/auto-resolve/",
            {"ids": [str(first.id), str(second.id)]},
            format="json",
        )

        self.assertEqual(200, response.status_code)
        self.assertEqual(2, response.json()["resolved"])
        self.assertEqual(2, response.json()["trashed"])
        self.assertEqual(0, response.json()["skipped"])

    def test_skips_a_group_that_is_no_longer_pending(self):
        duplicate = self._group(self._two_photos())
        duplicate.dismiss()

        response = self.client.post(
            "/api/duplicates/auto-resolve/",
            {"ids": [str(duplicate.id)]},
            format="json",
        )

        self.assertEqual(200, response.status_code)
        self.assertEqual(0, response.json()["resolved"])
        self.assertEqual(1, response.json()["skipped"])
        duplicate.refresh_from_db()
        self.assertEqual(Duplicate.ReviewStatus.DISMISSED, duplicate.review_status)

    def test_another_users_group_is_skipped(self):
        other = create_test_user()
        photos = (create_test_photo(owner=other), create_test_photo(owner=other))
        duplicate = create_test_duplicate(
            owner=other, duplicate_type=Duplicate.DuplicateType.VISUAL_DUPLICATE
        )
        for photo in photos:
            photo.duplicates.add(duplicate)

        response = self.client.post(
            "/api/duplicates/auto-resolve/",
            {"ids": [str(duplicate.id)]},
            format="json",
        )

        self.assertEqual(200, response.status_code)
        self.assertEqual(0, response.json()["resolved"])
        self.assertEqual(1, response.json()["skipped"])
        duplicate.refresh_from_db()
        self.assertEqual(Duplicate.ReviewStatus.PENDING, duplicate.review_status)

    def test_requires_at_least_one_id(self):
        response = self.client.post(
            "/api/duplicates/auto-resolve/", {"ids": []}, format="json"
        )

        self.assertEqual(400, response.status_code)
        self.assertEqual("ids", response.json()["errors"][0]["field"])

    def test_anonymous_is_refused(self):
        response = APIClient().post(
            "/api/duplicates/auto-resolve/", {"ids": [1]}, format="json"
        )

        self.assertEqual(401, response.status_code)
