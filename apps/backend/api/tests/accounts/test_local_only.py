"""The local-only gate (1.6.0.83): home and tunnel in, the internet out."""

import json
from unittest import mock

from django.http import HttpResponse
from django.test import RequestFactory, SimpleTestCase

from api.accounts.local_only import LocalOnlyGate, client_ip, is_home_address


class AddressTest(SimpleTestCase):
    def test_loopback_lan_and_tunnel_are_home(self):
        for address in (
            "127.0.0.1",
            "192.168.1.22",
            "10.0.0.5",
            "100.101.102.103",
            "::1",
        ):
            self.assertTrue(is_home_address(address), address)

    def test_a_public_address_is_not(self):
        for address in ("8.8.8.8", "1.1.1.1", "not an address", ""):
            self.assertFalse(is_home_address(address), address)


class GateTest(SimpleTestCase):
    def setUp(self):
        self.factory = RequestFactory()

    def gate(self, path: str, address: str, enabled: bool) -> int:
        request = self.factory.get(path, REMOTE_ADDR=address)
        config = mock.Mock(ACCESS_LOCAL_ONLY=enabled)
        with mock.patch("constance.config", config):
            response = LocalOnlyGate(lambda request: HttpResponse("ok"))(request)
        return response.status_code

    def test_it_is_off_by_default_and_answers_everyone(self):
        self.assertEqual(200, self.gate("/api/photos/", "8.8.8.8", enabled=False))

    def test_on_it_answers_the_lan_and_the_tunnel(self):
        self.assertEqual(200, self.gate("/api/photos/", "192.168.1.22", enabled=True))
        self.assertEqual(
            200, self.gate("/api/photos/", "100.101.102.103", enabled=True)
        )

    def test_on_it_refuses_a_public_caller_with_a_reason(self):
        request = self.factory.get("/api/photos/", REMOTE_ADDR="8.8.8.8")
        with mock.patch("constance.config", mock.Mock(ACCESS_LOCAL_ONLY=True)):
            response = LocalOnlyGate(lambda request: HttpResponse("ok"))(request)

        self.assertEqual(403, response.status_code)
        self.assertEqual("not_home", json.loads(response.content)["errors"][0]["code"])

    def test_a_health_probe_is_answered_even_from_outside(self):
        self.assertEqual(200, self.gate("/api/healthz/ready/", "8.8.8.8", enabled=True))

    def test_the_socket_address_is_what_counts(self):
        request = self.factory.get(
            "/api/photos/", REMOTE_ADDR="10.1.2.3", HTTP_X_FORWARDED_FOR="8.8.8.8"
        )

        self.assertEqual("10.1.2.3", client_ip(request))
