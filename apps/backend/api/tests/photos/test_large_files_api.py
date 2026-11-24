"""GET /api/large-files/: the library ordered by size, length or date.

The view exists because the photo lists group by day: there is no ordering by
file size anywhere else in the API, and a client that sorts one page of them
sorts nothing.
"""

from __future__ import annotations

from datetime import UTC

from django.test import TestCase
from rest_framework.test import APIClient

from api.models.photo import Photo
from api.tests.utils import create_test_photo, create_test_user

URL = "/api/large-files/"


class LargeFilesViewTest(TestCase):
    def setUp(self) -> None:
        self.user = create_test_user()
        self.other = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def photo_with_size(self, size: int, **kwargs: object) -> Photo:
        photo = create_test_photo(owner=self.user, **kwargs)
        file = photo.main_file
        assert file is not None
        file.size = size
        file.save(update_fields=["size"])
        return photo

    def test_it_lists_the_largest_first_by_default(self) -> None:
        small = self.photo_with_size(100)
        large = self.photo_with_size(9000)
        middle = self.photo_with_size(500)

        body = self.client.get(URL).json()

        self.assertEqual(body["count"], 3)
        self.assertEqual(
            [row["id"] for row in body["results"]],
            [str(large.pk), str(middle.pk), str(small.pk)],
        )
        self.assertEqual(body["results"][0]["size"], 9000)

    def test_smallest_first_when_asked(self) -> None:
        self.photo_with_size(100)
        self.photo_with_size(9000)

        body = self.client.get(URL, {"desc": "false"}).json()

        self.assertEqual([row["size"] for row in body["results"]], [100, 9000])

    def test_videos_only_filters_by_the_video_flag(self) -> None:
        self.photo_with_size(100)
        video = self.photo_with_size(200, video=True)

        body = self.client.get(URL, {"videos_only": "true"}).json()

        self.assertEqual([row["id"] for row in body["results"]], [str(video.pk)])
        self.assertTrue(body["results"][0]["video"])

    def test_ordering_by_date_taken(self) -> None:
        from datetime import datetime

        older = self.photo_with_size(
            10, exif_timestamp=datetime(2020, 1, 1, tzinfo=UTC)
        )
        newer = self.photo_with_size(
            20, exif_timestamp=datetime(2024, 1, 1, tzinfo=UTC)
        )

        body = self.client.get(URL, {"order": "exif_timestamp"}).json()

        self.assertEqual(
            [row["id"] for row in body["results"]], [str(newer.pk), str(older.pk)]
        )

    def test_it_never_lists_another_users_photos(self) -> None:
        create_test_photo(owner=self.other)

        body = self.client.get(URL).json()

        self.assertEqual(body["count"], 0)

    def test_trashed_and_removed_photos_are_left_out(self) -> None:
        self.photo_with_size(10, in_trashcan=True)
        self.photo_with_size(20, removed=True)
        kept = self.photo_with_size(30)

        body = self.client.get(URL).json()

        self.assertEqual([row["id"] for row in body["results"]], [str(kept.pk)])

    def test_it_pages(self) -> None:
        for index in range(3):
            self.photo_with_size(index + 1)

        body = self.client.get(URL, {"page_size": 2}).json()

        self.assertEqual(body["count"], 3)
        self.assertEqual(len(body["results"]), 2)
        self.assertIsNotNone(body["next"])

    def test_anonymous_is_refused(self) -> None:
        self.client.force_authenticate(user=None)

        self.assertEqual(self.client.get(URL).status_code, 401)
