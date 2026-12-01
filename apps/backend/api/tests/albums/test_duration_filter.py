"""The timeline's duration and height filters (1.6.0.73).

``video_length`` is text, so the duration condition is a cast annotation behind a
subquery: a string compare would call 9 longer than 10. Both filters are ignored when the
value makes no sense, so a hand-edited URL never breaks a page.
"""

from django.test import TestCase

from api.albums.timeline_filter import resolve_timeline_filter
from api.models import Photo
from api.tests.utils import create_test_photo, create_test_user


class DurationAndHeightFilterTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.short = create_test_photo(owner=self.user, video=True)
        self.long = create_test_photo(owner=self.user, video=True)
        self.still = create_test_photo(owner=self.user)
        Photo.objects.filter(pk=self.short.pk).update(video_length="9.5")
        Photo.objects.filter(pk=self.long.pk).update(video_length="600.0")
        Photo.objects.filter(pk=self.still.pk).update(video_length="")

    def ids(self, params: dict[str, object]) -> set[str]:
        from api.albums.timeline_filter import timeline_filter_q

        filters = timeline_filter_q(self.user, params)
        return set(Photo.objects.filter(*filters).values_list("image_hash", flat=True))

    def test_a_duration_keeps_only_longer_videos(self):
        # 9.5 is shorter than 600, and the string compare would say otherwise.
        self.assertEqual({self.long.image_hash}, self.ids({"min_video_seconds": "300"}))
        self.assertEqual(
            {self.short.image_hash, self.long.image_hash},
            self.ids({"min_video_seconds": "5"}),
        )

    def test_a_photo_with_no_duration_is_never_kept(self):
        self.assertNotIn(self.still.image_hash, self.ids({"min_video_seconds": "1"}))

    def test_a_nonsense_value_is_ignored(self):
        self.assertEqual(
            {self.short.image_hash, self.long.image_hash, self.still.image_hash},
            self.ids({"min_video_seconds": "abc"}),
        )
        self.assertEqual(
            {self.short.image_hash, self.long.image_hash, self.still.image_hash},
            self.ids({"min_video_seconds": "0"}),
        )

    def test_the_height_filter_reads_the_metadata_row(self):
        # The factory writes the metadata row only for the fields it is given.
        tall = create_test_photo(owner=self.user, height=2160)
        create_test_photo(owner=self.user, height=1080)

        self.assertEqual({tall.image_hash}, self.ids({"min_height": "2000"}))

    def test_the_filter_is_carried_on_the_dataclass(self):
        self.assertEqual(
            300,
            resolve_timeline_filter(
                self.user, {"min_video_seconds": 300}
            ).min_video_seconds,
        )
        self.assertIsNone(
            resolve_timeline_filter(
                self.user, {"min_video_seconds": "-5"}
            ).min_video_seconds
        )
