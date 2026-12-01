"""``POST /api/db-backup/export/`` (1.6.0.75): a copy that leaves the machine."""

import tempfile
from pathlib import Path
from unittest import mock

from django.test import TestCase
from rest_framework.test import APIClient

from api.photos.backup_export import export_backup
from api.tests.utils import create_test_user


def make_backup(folder: Path, name: str = "librephotos-2026-12-01.sqlite3") -> Path:
    """A stand-in backup file, so no database is involved."""
    path = folder / name
    path.write_bytes(b"backup bytes")
    return path


class ExportBackupTest(TestCase):
    def test_a_backup_is_copied_to_the_folder_and_says_where(self):
        with (
            tempfile.TemporaryDirectory() as source_dir,
            tempfile.TemporaryDirectory() as target_dir,
        ):
            make_backup(Path(source_dir))
            with mock.patch(
                "api.photos.backup_export.backup_directory",
                return_value=Path(source_dir),
            ):
                path, size = export_backup(target_dir)

            self.assertEqual(Path(target_dir) / "librephotos-2026-12-01.sqlite3", path)
            self.assertTrue(path.is_file())
            self.assertEqual(len(b"backup bytes"), size)

    def test_a_folder_that_does_not_exist_is_refused(self):
        with tempfile.TemporaryDirectory() as source_dir:
            make_backup(Path(source_dir))
            with (
                mock.patch(
                    "api.photos.backup_export.backup_directory",
                    return_value=Path(source_dir),
                ),
                self.assertRaises(ValueError) as caught,
            ):
                export_backup("/nowhere/at/all")

            self.assertIn("not an existing folder", str(caught.exception))

    def test_a_named_backup_must_exist(self):
        with (
            tempfile.TemporaryDirectory() as source_dir,
            tempfile.TemporaryDirectory() as target_dir,
        ):
            make_backup(Path(source_dir))
            with (
                mock.patch(
                    "api.photos.backup_export.backup_directory",
                    return_value=Path(source_dir),
                ),
                self.assertRaises(ValueError),
            ):
                export_backup(target_dir, "librephotos-1999-01-01.sqlite3")

    def test_an_install_without_backups_says_so(self):
        with tempfile.TemporaryDirectory() as target_dir:
            with (
                mock.patch(
                    "api.photos.backup_export.backup_directory", return_value=None
                ),
                self.assertRaises(ValueError),
            ):
                export_backup(target_dir)


class ExportEndpointTest(TestCase):
    def setUp(self):
        self.user = create_test_user(is_staff=True)
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_exporting_the_newest_backup_answers_its_path(self):
        with (
            tempfile.TemporaryDirectory() as source_dir,
            tempfile.TemporaryDirectory() as target_dir,
        ):
            make_backup(Path(source_dir))
            with mock.patch(
                "api.views.db_backup.export_backup",
                return_value=(Path(target_dir) / "librephotos-2026-12-01.sqlite3", 12),
            ):
                response = self.client.post(
                    "/api/db-backup/export/", {"target_dir": target_dir}, format="json"
                )

            self.assertEqual(200, response.status_code, response.content[:200])
            self.assertEqual(12, response.json()["size_bytes"])
            self.assertIn("Copied to", response.json()["message"])

    def test_a_bad_folder_is_a_400_naming_the_field(self):
        with mock.patch(
            "api.views.db_backup.export_backup",
            side_effect=ValueError("not an existing folder"),
        ):
            response = self.client.post(
                "/api/db-backup/export/", {"target_dir": "/nope"}, format="json"
            )

        self.assertEqual(400, response.status_code)
        self.assertEqual("target_dir", response.json()["errors"][0]["field"])

    def test_anonymous_is_refused(self):
        self.assertEqual(
            401,
            APIClient().post("/api/db-backup/export/", {}, format="json").status_code,
        )
