"""``/api/db-backup/`` (1.6.0.60): the list of backups, one made now, staff only.

The tray's one-click backup proved the service; this is the same call behind the
web UI, plus the daily schedule the read makes sure of.
"""

import datetime
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

from django.test import TestCase
from rest_framework.test import APIClient

from api.jobs.db_backup_job import DAILY_BACKUP_TASK, backup_files
from api.models.task_queue import TaskSchedule
from api.tests.utils import create_test_user

DAILY = TaskSchedule.DAILY


def staff() -> object:
    user = create_test_user()
    user.is_staff = True
    user.save(update_fields=["is_staff"])
    return user


class DatabaseBackupViewTest(TestCase):
    def setUp(self):
        self.user = staff()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_reading_schedules_the_daily_backup_once(self):
        with mock.patch("api.views.db_backup.backup_files", return_value=[]):
            first = self.client.get("/api/db-backup/")
            second = self.client.get("/api/db-backup/")

        self.assertEqual(200, first.status_code, first.content[:200])
        self.assertEqual(200, second.status_code)
        self.assertEqual(1, TaskSchedule.objects.filter(func=DAILY_BACKUP_TASK).count())
        self.assertEqual(
            DAILY, TaskSchedule.objects.get(func=DAILY_BACKUP_TASK).schedule_type
        )

    def test_reading_lists_the_backups_newest_first(self):
        # SimpleNamespace, not Mock: Mock treats `name=` as its own name, not an attribute.
        entry = SimpleNamespace(
            name="librephotos-20260101-000000.sqlite3",
            size_bytes=2048,
            created_at=datetime.datetime(2026, 1, 1, tzinfo=datetime.UTC),
        )
        with mock.patch("api.views.db_backup.backup_files", return_value=[entry]):
            response = self.client.get("/api/db-backup/")

        self.assertEqual(200, response.status_code, response.content[:200])
        body = response.json()
        self.assertEqual("", body["message"])
        self.assertEqual(
            "librephotos-20260101-000000.sqlite3", body["backups"][0]["name"]
        )
        self.assertEqual(2048, body["backups"][0]["size_bytes"])

    def test_a_post_runs_one_and_says_what_happened(self):
        with (
            mock.patch(
                "api.views.db_backup.run_backup",
                return_value="Backed up to 备份/x.sqlite3.",
            ),
            mock.patch("api.views.db_backup.backup_files", return_value=[]),
        ):
            response = self.client.post("/api/db-backup/", {}, format="json")

        self.assertEqual(200, response.status_code, response.content[:200])
        self.assertEqual("Backed up to 备份/x.sqlite3.", response.json()["message"])

    def test_a_non_staff_user_is_refused(self):
        plain = create_test_user()
        client = APIClient()
        client.force_authenticate(user=plain)

        self.assertEqual(403, client.get("/api/db-backup/").status_code)
        self.assertEqual(
            403, client.post("/api/db-backup/", {}, format="json").status_code
        )

    def test_anonymous_is_refused(self):
        self.assertEqual(401, APIClient().get("/api/db-backup/").status_code)


class BackupFilesTest(TestCase):
    def test_the_folder_listing_names_its_files_newest_first(self):

        folder = Path(self.temporary_folder())
        (folder / "librephotos-old.sqlite3").write_bytes(b"x" * 10)
        (folder / "librephotos-new.sqlite3").write_bytes(b"x" * 20)

        with mock.patch("api.jobs.db_backup_job.backup_directory", return_value=folder):
            entries = backup_files()

        self.assertEqual(
            ["librephotos-new.sqlite3", "librephotos-old.sqlite3"],
            [entry.name for entry in entries],
        )
        self.assertEqual(20, entries[0].size_bytes)

    def temporary_folder(self) -> str:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        return tmp.name
