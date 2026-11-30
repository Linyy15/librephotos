"""``GET /api/access/`` (1.6.0.63): the LAN and tunnel addresses this install answers on."""

from unittest import mock

from django.test import TestCase
from rest_framework.test import APIClient

from api.tests.utils import create_test_user
from api.views.access import access_addresses, is_tunnel_address


class TunnelAddressTest(TestCase):
    def test_the_overlay_range_is_a_tunnel_and_the_lan_is_not(self):
        self.assertTrue(is_tunnel_address("100.101.102.103"))
        self.assertFalse(is_tunnel_address("192.168.1.22"))
        self.assertFalse(is_tunnel_address("100.63.0.1"))
        self.assertFalse(is_tunnel_address("not an address"))


class AccessAddressesTest(TestCase):
    def test_lan_and_tunnel_addresses_are_split(self):
        with mock.patch(
            "api.views.access.lan.lan_ipv4_addresses",
            return_value=["192.168.1.22", "100.99.1.2"],
        ):
            lan_urls, tunnel_urls = access_addresses(8443, "https")

        self.assertEqual(["https://192.168.1.22:8443"], lan_urls)
        self.assertEqual(["https://100.99.1.2:8443"], tunnel_urls)


class AccessViewTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_it_answers_the_scheme_and_the_addresses(self):
        with mock.patch(
            "api.views.access.lan.lan_ipv4_addresses", return_value=["192.168.1.22"]
        ):
            response = self.client.get(
                "/api/access/", HTTP_HOST="localhost:8000", SERVER_PORT="8000"
            )

        self.assertEqual(200, response.status_code, response.content[:200])
        body = response.json()
        self.assertEqual("http", body["scheme"])
        self.assertFalse(body["is_secure"])
        self.assertEqual(["http://192.168.1.22:8000"], body["lan_urls"])
        self.assertEqual([], body["tunnel_urls"])

    def test_an_https_request_says_so(self):
        with mock.patch(
            "api.views.access.lan.lan_ipv4_addresses", return_value=["192.168.1.22"]
        ):
            response = self.client.get(
                "/api/access/",
                secure=True,
                HTTP_HOST="localhost:8443",
                SERVER_PORT="8443",
            )

        self.assertEqual("https", response.json()["scheme"])
        self.assertTrue(response.json()["is_secure"])

    def test_anonymous_is_refused(self):
        self.assertEqual(401, APIClient().get("/api/access/").status_code)
