"""The Places map's year filter (1.6.0.57).

The map, the place grid and a point's photos can show one year; the map also says
which years it has, so the page offers no year that would draw nothing.
"""

import datetime

from django.test import TestCase
from rest_framework.test import APIClient

from api.tests.utils import create_test_photo, create_test_user


def located(user, year: int, latitude: float, longitude: float):
    photo = create_test_photo(owner=user)
    photo.exif_gps_lat = latitude
    photo.exif_gps_lon = longitude
    photo.exif_timestamp = datetime.datetime(year, 6, 1, 12, tzinfo=datetime.UTC)
    photo.save(update_fields=["exif_gps_lat", "exif_gps_lon", "exif_timestamp"])
    return photo


class MapYearFilterTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.old = located(self.user, 2019, 41.1, 9.1)
        self.new = located(self.user, 2024, 45.0, 7.0)

    def points(self, query: str = "") -> dict:
        response = self.client.get(f"/api/photos/map-points/{query}")
        self.assertEqual(200, response.status_code, response.content[:200])
        return response.json()

    def test_the_answer_names_the_years_it_has(self):
        body = self.points()

        self.assertEqual([2019, 2024], body["years"])
        self.assertEqual(2, body["photo_count"])

    def test_a_year_narrows_the_points(self):
        body = self.points("?year=2019")

        self.assertEqual(1, body["photo_count"])
        self.assertEqual([2019], body["years"])

    def test_a_year_narrows_the_photos_in_a_view(self):
        response = self.client.get(
            "/api/photos/in-bounds/?south=0&west=0&north=90&east=90&year=2024"
        )

        self.assertEqual(200, response.status_code, response.content[:200])
        hashes = [row["image_hash"] for row in response.json()["results"]]
        self.assertEqual([self.new.image_hash], hashes)

    def test_a_year_that_has_nothing_answers_empty(self):
        body = self.points("?year=2001")

        self.assertEqual(0, body["photo_count"])
        self.assertEqual([], body["points"])
        self.assertEqual([], body["years"])

    def test_a_year_out_of_range_is_a_400(self):
        response = self.client.get("/api/photos/map-points/?year=1800")

        self.assertEqual(400, response.status_code)
        self.assertEqual("year", response.json()["errors"][0]["field"])
