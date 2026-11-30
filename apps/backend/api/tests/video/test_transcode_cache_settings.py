"""The video cache limits are site settings now (1.6.0.61).

The size and the free space it leaves were environment variables only; the Site
Settings page stores them, and the environment keeps its meaning as the default.
"""

from constance import config as site_config
from constance.test import override_config
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from api.tests.utils import create_test_user
from api.video import transcode_cache
from api.video.transcode_cache import BYTES_PER_GB


class CacheLimitSettingsTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.user.is_staff = True
        self.user.save(update_fields=["is_staff"])
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    @override_settings(TRANSCODE_CACHE_MAX_GB=7, TRANSCODE_CACHE_MIN_FREE_GB=1)
    def test_without_a_stored_value_the_environment_decides(self):
        self.assertEqual(7 * BYTES_PER_GB, transcode_cache._max_bytes())
        self.assertEqual(1 * BYTES_PER_GB, transcode_cache._min_free_bytes())

    @override_config(TRANSCODE_CACHE_MAX_GB=3.5, TRANSCODE_CACHE_MIN_FREE_GB=0.5)
    @override_settings(TRANSCODE_CACHE_MAX_GB=7, TRANSCODE_CACHE_MIN_FREE_GB=1)
    def test_a_stored_value_wins_over_the_environment(self):
        self.assertEqual(3.5 * BYTES_PER_GB, transcode_cache._max_bytes())
        self.assertEqual(0.5 * BYTES_PER_GB, transcode_cache._min_free_bytes())

    def test_the_settings_endpoint_reports_and_stores_them(self):
        with override_config(TRANSCODE_CACHE_MAX_GB=12, TRANSCODE_CACHE_MIN_FREE_GB=4):
            body = self.client.get("/api/sitesettings/").json()

        self.assertEqual(12, body["transcode_cache_max_gb"])
        self.assertEqual(4, body["transcode_cache_min_free_gb"])

        response = self.client.post(
            "/api/sitesettings/",
            {"transcode_cache_max_gb": 20, "transcode_cache_min_free_gb": 3},
            format="json",
        )

        self.assertEqual(200, response.status_code, response.content[:200])
        self.assertEqual(20, site_config.TRANSCODE_CACHE_MAX_GB)
        self.assertEqual(3, site_config.TRANSCODE_CACHE_MIN_FREE_GB)

    def test_a_string_is_refused(self):
        response = self.client.post(
            "/api/sitesettings/", {"transcode_cache_max_gb": "20"}, format="json"
        )

        self.assertEqual(400, response.status_code)
        self.assertEqual(
            "transcode_cache_max_gb", response.json()["errors"][0]["field"]
        )
