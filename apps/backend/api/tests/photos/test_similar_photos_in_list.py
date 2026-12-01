"""A list of photos never asks the similarity sidecar for each row (1.6.0.56).

``PhotoSerializer.similar_photos`` is one sidecar call per photo. On the detail
page that is what it is for; in a list it made a page of 200 photos take 14.6 s
inside one request. The bulk endpoints had the same failure and dropped the
payload (#2328); a list keeps its payload and leaves this field empty.
"""

from unittest import mock

from django.test import TestCase
from rest_framework.test import APIClient

from api.models import Photo
from api.serializers.photos import PhotoSerializer
from api.tests.utils import create_test_photo, create_test_user


class SimilarPhotosInListTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.photo = create_test_photo(owner=self.user)

    def test_the_list_answer_does_not_call_the_sidecar(self):
        with mock.patch("api.serializers.photos.search_similar_image") as similar:
            response = self.client.get("/api/photos/?page=1&page_size=10")

        self.assertEqual(200, response.status_code, response.content[:200])
        similar.assert_not_called()
        rows = response.json()["results"]
        self.assertTrue(rows)
        self.assertEqual([], rows[0]["similar_photos"])

    def test_the_detail_answer_still_asks(self):
        with mock.patch(
            "api.serializers.photos.search_similar_image", return_value={"result": []}
        ) as similar:
            response = self.client.get(f"/api/photos/{self.photo.image_hash}/")

        self.assertEqual(200, response.status_code, response.content[:200])
        similar.assert_called_once()
        self.assertEqual([], response.json()["similar_photos"])

    def test_a_serialized_list_leaves_the_field_empty(self):
        with mock.patch("api.serializers.photos.search_similar_image") as similar:
            data = PhotoSerializer(
                Photo.objects.filter(pk=self.photo.pk), many=True
            ).data

        similar.assert_not_called()
        self.assertEqual([], data[0]["similar_photos"])
