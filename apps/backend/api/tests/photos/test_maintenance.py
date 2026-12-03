"""Database maintenance: the report, the thresholds, and refusing to run while the queue is busy."""

from __future__ import annotations

import os

from django.db import connection
from django.test import TestCase, TransactionTestCase
from rest_framework.test import APIClient

from api.jobs import store
from api.models import QueuedTask
from api.models.task_queue import RUNNING
from api.photos import maintenance
from api.tests.utils import create_test_user

URL = "/api/library/maintenance/"


def noop() -> None:
    """A task body nothing runs."""


def on_disk() -> bool:
    """The suite's database is a file; an in-memory one has no free pages and cannot be vacuumed."""
    return str(connection.settings_dict["NAME"]) != ":memory:"


class MaintenanceReportTest(TestCase):
    def setUp(self) -> None:
        self.admin = create_test_user(is_admin=True)
        self.client = APIClient()
        self.client.force_authenticate(user=self.admin)

    def test_the_report_names_the_free_space(self) -> None:
        response = self.client.get(URL)

        self.assertEqual(response.status_code, 200, response.content)
        body = response.json()
        self.assertGreaterEqual(body["free_bytes"], 0)
        self.assertGreaterEqual(body["free_ratio"], 0.0)
        self.assertTrue(body["queue_idle"])

    def test_a_non_admin_may_not_ask(self) -> None:
        self.client.force_authenticate(user=create_test_user())

        self.assertIn(self.client.get(URL).status_code, (401, 403))

    def test_the_report_says_the_queue_is_busy_while_a_task_runs(self) -> None:
        task = store.add(noop, (), None, store.Placement(queue="default"))
        QueuedTask.objects.filter(pk=task.pk).update(status=RUNNING)

        self.assertFalse(self.client.get(URL).json()["queue_idle"])

    def test_a_vacuum_is_refused_while_the_queue_is_busy(self) -> None:
        task = store.add(noop, (), None, store.Placement(queue="default"))
        QueuedTask.objects.filter(pk=task.pk).update(status=RUNNING)

        response = self.client.post(URL)

        self.assertEqual(response.status_code, 409, response.content)
        self.assertEqual(response.json()["errors"][0]["code"], "maintenance_busy")


class ThresholdTest(TransactionTestCase):
    def setUp(self) -> None:
        if not on_disk():
            self.skipTest("the test database is in memory")
        state = maintenance._state_file()
        if os.path.exists(state):
            os.remove(state)

    def test_a_file_that_was_never_vacuumed_asks_for_one(self) -> None:
        wanted, reason = maintenance.should_vacuum()

        self.assertTrue(wanted, reason)

    def test_a_vacuum_records_when_it_ran(self) -> None:
        result = maintenance.vacuum()

        self.assertIn("saved_bytes", result)
        self.assertGreaterEqual(int(result["saved_bytes"]), 0)
        self.assertIsNotNone(maintenance.last_vacuum_at())
        self.assertFalse(
            maintenance.should_vacuum()[0], "a fresh vacuum asks for nothing"
        )
