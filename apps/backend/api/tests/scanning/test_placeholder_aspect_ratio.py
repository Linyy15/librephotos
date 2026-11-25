"""A photo is visible from the moment it is imported (1.6.0.13).

Every grid view filters on ``thumbnail__aspect_ratio__isnull=False``, so a photo
whose ratio is still NULL was invisible: a scan of a large library looked like it
imported nothing until the thumbnails caught up. A new thumbnail now starts with
the square placeholder ratio, so the photo shows at once, and rendering (or the
repair pass) replaces it with the real one.
"""

import os
import shutil
import tempfile

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from api.directory_watcher.scan_jobs import backfill_missing_aspect_ratios
from api.models import Thumbnail
from api.tests.utils import create_test_photo, create_test_user


class PlaceholderAspectRatioTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_the_placeholder_is_the_square_ratio(self):
        self.assertEqual(Thumbnail.PLACEHOLDER_ASPECT_RATIO, 1.0)

    def test_a_photo_with_a_ratio_is_in_the_timeline(self):
        photo = create_test_photo(owner=self.user)
        Thumbnail.objects.filter(photo=photo).update(
            aspect_ratio=Thumbnail.PLACEHOLDER_ASPECT_RATIO
        )
        photos = self.client.get("/api/photos/").json()
        rows = photos.get("results", photos)
        self.assertIn(photo.image_hash, [row["image_hash"] for row in rows])

    def test_a_photo_without_any_ratio_is_left_out(self):
        # The behaviour the placeholder replaces: a NULL ratio hides the photo.
        photo = create_test_photo(owner=self.user)
        Thumbnail.objects.filter(photo=photo).update(aspect_ratio=None)
        photos = self.client.get("/api/photos/").json()
        rows = photos.get("results", photos)
        self.assertNotIn(photo.image_hash, [row["image_hash"] for row in rows])


class BackfillRepairsThePlaceholderTest(TestCase):
    def setUp(self):
        self.root = os.path.normpath(tempfile.mkdtemp(prefix="lp-aspect-"))
        self.addCleanup(shutil.rmtree, self.root, ignore_errors=True)
        ctx = override_settings(DATA_ROOT=self.root)
        ctx.enable()
        self.addCleanup(ctx.disable)

    def test_the_repair_pass_leaves_a_placeholder_it_cannot_measure(self):
        user = create_test_user()
        photo = create_test_photo(owner=user)
        # A row whose big thumbnail file is not on disk: the ratio cannot be
        # measured, so the pass must not claim the photo is fixed.
        Thumbnail.objects.filter(photo=photo).update(
            aspect_ratio=Thumbnail.PLACEHOLDER_ASPECT_RATIO, thumbnail_big=""
        )
        self.assertEqual(backfill_missing_aspect_ratios(user), 1)

    def test_a_photo_without_a_thumbnail_row_is_left_alone(self):
        self.assertEqual(backfill_missing_aspect_ratios(create_test_user()), 0)
