"""The route that serves the web app: a real file in the build is served as
itself, anything else as index.html (1.6.0.42).

Before, /sw.js and /icons/... came back as the app's HTML: the service worker
arrived as text/html, which the browser refuses to register, and the home screen
icon was a page.
"""

import os
import shutil
import tempfile
from unittest import mock

from django.test import RequestFactory, TestCase, override_settings

from librephotos.urls import FrontendView


class FrontendBuildServingTest(TestCase):
    def setUp(self):
        self.code = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.code)
        self.build = os.path.join(self.code, "frontend_build")
        os.makedirs(os.path.join(self.build, "icons"))
        self.write("index.html", "<html>app</html>")
        self.write("sw.js", "self.addEventListener('install', () => {});")
        self.write("icons/icon-192x192.png", b"\x89PNG")

    def write(self, relative, content):
        path = os.path.join(self.build, relative)
        mode = "wb" if isinstance(content, bytes) else "w"
        with open(path, mode) as handle:
            handle.write(content)

    def get(self, path):
        with override_settings(BASE_DIR=os.path.join(self.code, "librephotos")):
            return FrontendView.as_view()(RequestFactory().get(path))

    def test_a_service_worker_is_javascript(self):
        response = self.get("/sw.js")

        self.assertEqual("application/javascript", response["Content-Type"])
        self.assertIn(b"addEventListener", response.content)

    def test_an_icon_is_its_own_type(self):
        self.assertEqual(
            "image/png", self.get("/icons/icon-192x192.png")["Content-Type"]
        )

    def test_an_app_route_is_the_app(self):
        for path in ("/", "/albums", "/person/1"):
            with self.subTest(path=path):
                response = self.get(path)
                self.assertEqual("text/html", response["Content-Type"])
                self.assertIn(b"<html>app</html>", response.content)

    def test_a_path_outside_the_build_is_the_app(self):
        with mock.patch("os.path.isfile", return_value=True):
            response = self.get("/../secret.txt")
        self.assertEqual("text/html", response["Content-Type"])
