"""The certificate reaches the server (1.6.0.62).

The end-to-end proof needs a real certificate and a listening port; these keep
the parts that decide *what* is served: the pair rule, the scheme in the URLs
and the CSRF origins, and the placeholder getting the certificate.
"""

import tempfile
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from librephotos import lan, standalone, startup_page


class TlsFilesTest(SimpleTestCase):
    def test_no_certificate_means_plain_http(self):
        self.assertIsNone(standalone._tls_files(None, None))

    def test_a_certificate_without_its_key_is_refused(self):
        with self.assertRaises(SystemExit):
            standalone._tls_files("cert.pem", None)
        with self.assertRaises(SystemExit):
            standalone._tls_files(None, "key.pem")

    def test_a_missing_file_is_named(self):
        with self.assertRaises(SystemExit) as caught:
            standalone._tls_files("/nowhere/cert.pem", "/nowhere/key.pem")
        self.assertIn("/nowhere/cert.pem", str(caught.exception))

    def test_a_pair_comes_back_as_the_certificate_and_key(self):
        with tempfile.TemporaryDirectory() as folder:
            cert = Path(folder) / "cert.pem"
            key = Path(folder) / "key.pem"
            cert.write_text("x", encoding="utf-8")
            key.write_text("x", encoding="utf-8")

            self.assertEqual(
                (str(cert), str(key)), standalone._tls_files(str(cert), str(key))
            )


class SchemeTest(SimpleTestCase):
    def test_the_lan_urls_take_the_scheme(self):
        with mock.patch.object(lan, "lan_ipv4_addresses", return_value=["192.168.1.5"]):
            self.assertEqual(["https://192.168.1.5:8000"], lan.lan_urls(8000, "https"))
            self.assertEqual(["http://192.168.1.5:8000"], lan.lan_urls(8000))

    def test_csrf_trusts_the_origin_the_server_serves(self):
        with mock.patch.object(lan, "lan_ipv4_addresses", return_value=["192.168.1.5"]):
            origins = lan.trusted_origins("0.0.0.0", 8443, "https")

        self.assertIn("https://localhost:8443", origins)
        self.assertIn("https://192.168.1.5:8443", origins)
        self.assertNotIn("http://192.168.1.5:8443", origins)


class StartupPageTlsTest(SimpleTestCase):
    def test_serve_in_thread_hands_the_certificate_to_the_page(self):
        # The page binds a port and wraps a socket; what this checks is that the
        # certificate reaches it at all.
        page = mock.Mock()
        with (
            mock.patch.object(
                startup_page, "StartupPage", return_value=page
            ) as page_class,
            mock.patch.object(startup_page.threading, "Thread"),
        ):
            startup_page.serve_in_thread(
                "127.0.0.1",
                8001,
                startup_page.Phase,
                True,
                "1.6.0.62",
                tls=("c.pem", "k.pem"),
            )

        page_class.assert_called_once_with(
            ("127.0.0.1", 8001), mock.ANY, True, "1.6.0.62", ("c.pem", "k.pem")
        )
