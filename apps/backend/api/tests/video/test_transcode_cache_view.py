"""``GET``/``DELETE /api/video/transcode-cache/`` (1.6.0.39): the cache's
figures and emptying it, against a real directory."""

import tempfile
from pathlib import Path

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from api.tests.utils import create_test_user
from api.video import transcode_cache


class TranscodeCacheViewTestCase(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.overrides = override_settings(
            TRANSCODE_CACHE_ROOT=str(self.root),
            TRANSCODE_CACHE_MAX_GB=10,
            TRANSCODE_CACHE_MIN_FREE_GB=0,
            TRANSCODE_CACHE_MAX_CONCURRENT=1,
        )
        self.overrides.enable()

    def tearDown(self):
        self.overrides.disable()
        self.tmp.cleanup()

    def _cached(self, name: str, size: int) -> None:
        (self.root / name).write_bytes(b"x" * size)

    def test_reports_what_the_cache_holds(self):
        self._cached("a.mp4", 100)
        self._cached("b.mp4", 40)
        # A part-file is a conversion in progress, not a cached video.
        (self.root / "c.mp4.part").write_bytes(b"x" * 7)

        response = self.client.get("/api/video/transcode-cache/")

        self.assertEqual(200, response.status_code)
        body = response.json()
        self.assertTrue(body["enabled"])
        self.assertEqual(2, body["count"])
        self.assertEqual(140, body["bytes"])
        self.assertEqual(1, body["in_flight"])
        self.assertEqual(str(self.root), body["path"])
        self.assertGreater(body["max_bytes"], 0)

    def test_an_empty_cache_reports_zero(self):
        response = self.client.get("/api/video/transcode-cache/")

        self.assertEqual(200, response.status_code)
        self.assertEqual(0, response.json()["count"])
        self.assertEqual(0, response.json()["bytes"])

    def test_clearing_frees_the_cached_files_but_keeps_part_files(self):
        self._cached("a.mp4", 100)
        self._cached("b.mp4", 40)
        (self.root / "c.mp4.part").write_bytes(b"x" * 7)

        response = self.client.delete("/api/video/transcode-cache/")

        self.assertEqual(200, response.status_code)
        self.assertEqual(2, response.json()["removed"])
        self.assertEqual(140, response.json()["freed_bytes"])
        self.assertFalse((self.root / "a.mp4").exists())
        # Its ffmpeg is still writing it.
        self.assertTrue((self.root / "c.mp4.part").exists())

    def test_a_disabled_cache_says_so_and_clears_nothing(self):
        with override_settings(TRANSCODE_CACHE_ROOT=""):
            body = self.client.get("/api/video/transcode-cache/").json()
            self.assertFalse(body["enabled"])
            cleared = self.client.delete("/api/video/transcode-cache/").json()

        self.assertEqual({"removed": 0, "freed_bytes": 0}, cleared)

    def test_a_cache_directory_that_does_not_exist_yet_reports_its_volumes_space(self):
        """The settings card must not say "0 B free" before the first conversion."""
        missing = self.root / "not" / "created" / "yet"
        with override_settings(TRANSCODE_CACHE_ROOT=str(missing)):
            body = self.client.get("/api/video/transcode-cache/").json()

        self.assertGreater(body["free_bytes"], 0)

    def test_anonymous_is_refused(self):
        self.assertEqual(
            401, APIClient().get("/api/video/transcode-cache/").status_code
        )

    def test_stats_marks_a_finished_conversion_as_cached(self):
        self._cached("abc123.mp4", 10)

        self.assertEqual(10, transcode_cache.stats()["bytes"])
