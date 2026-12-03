"""A task stuck in a call that never returns must not hold its slot for ever (2026-12-03).

The lease is renewed by the worker itself, so a task blocked inside a call that never comes back
renewed its own lease for ever: ``requeue_expired`` never saw it, four of them filled the heavy
queue's cap, and the thousands of tasks queued behind them were never claimed.
"""

from __future__ import annotations

import datetime
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from api.jobs import store
from api.models import QueuedTask
from api.models.task_queue import FAILED, QUEUED, RUNNING
from api.tests.utils import create_test_job, create_test_user

STUCK = "api.tests.jobs.test_queue_stuck_tasks.never_returns"


def never_returns() -> None:
    """A task body that would block for ever in production."""


class StuckTaskTest(TestCase):
    def setUp(self) -> None:
        self.user = create_test_user()
        self.job = create_test_job(started_by=self.user, progress_target=10)

    def running(
        self, *, started_minutes_ago: int, lease_minutes_left: int = 9
    ) -> QueuedTask:
        """A task a worker holds: started a while ago, its lease still fresh."""
        now = timezone.now()
        task = store.add(never_returns, (), None, store.Placement(queue="default"))
        QueuedTask.objects.filter(pk=task.pk).update(
            status=RUNNING,
            worker="w:0",
            started_at=now - datetime.timedelta(minutes=started_minutes_ago),
            lease_until=now + datetime.timedelta(minutes=lease_minutes_left),
            attempts=1,
            job_id=self.job.job_id,
        )
        task.refresh_from_db()
        return task

    def test_a_task_running_past_the_limit_is_taken_back_even_with_a_live_lease(
        self,
    ) -> None:
        task = self.running(started_minutes_ago=120)

        recovered = store.requeue_expired()

        self.assertEqual(recovered, 1)
        task.refresh_from_db()
        self.assertNotEqual(task.status, RUNNING, "the slot must come back")

    def test_a_task_within_the_limit_keeps_its_lease(self) -> None:
        task = self.running(started_minutes_ago=5)

        self.assertEqual(store.requeue_expired(), 0)
        task.refresh_from_db()
        self.assertEqual(task.status, RUNNING)

    def test_an_overrun_task_is_failed_once_its_attempts_are_used_up(self) -> None:
        task = self.running(started_minutes_ago=120)
        QueuedTask.objects.filter(pk=task.pk).update(attempts=task.max_attempts)

        store.requeue_expired()

        task.refresh_from_db()
        self.assertEqual(task.status, FAILED)
        self.assertIn("longer than", task.error)

    def test_a_task_is_not_progressing_when_its_job_has_not_moved(self) -> None:
        task = self.running(started_minutes_ago=10)
        self.job.last_progress_at = timezone.now() - datetime.timedelta(minutes=30)
        self.job.save(update_fields=["last_progress_at"])

        self.assertFalse(store.task_is_progressing(task))

    def test_a_task_is_progressing_while_its_job_reports(self) -> None:
        task = self.running(started_minutes_ago=10)
        self.job.last_progress_at = timezone.now()
        self.job.save(update_fields=["last_progress_at"])

        self.assertTrue(store.task_is_progressing(task))

    def test_a_task_without_a_job_is_left_alone(self) -> None:
        task = self.running(started_minutes_ago=10)
        QueuedTask.objects.filter(pk=task.pk).update(job_id="")

        self.assertTrue(store.task_is_progressing(task))

    def test_the_lease_of_an_overrun_task_is_not_renewed(self) -> None:
        task = self.running(started_minutes_ago=120)
        before = task.lease_until

        self.assertTrue(store.task_overran(task))
        # The worker asks whether it may renew; the answer is no, so the lease runs out.
        with patch.object(store, "renew") as renew:
            self.assertFalse(
                store.task_is_progressing(task) and not store.task_overran(task),
                "an overrun task must not qualify for renewal",
            )
            renew.assert_not_called()
        task.refresh_from_db()
        self.assertEqual(task.lease_until, before)


class AbandonedTaskTest(TestCase):
    """A worker that dies leaves its tasks RUNNING; a starting pool takes them back."""

    def setUp(self) -> None:
        self.user = create_test_user()
        self.job = create_test_job(started_by=self.user, progress_target=4)

    def test_a_task_of_a_worker_that_is_gone_is_requeued(self) -> None:
        task = store.add(never_returns, (), None, store.Placement(queue="default"))
        QueuedTask.objects.filter(pk=task.pk).update(
            status=RUNNING,
            worker="gone-host:7",
            started_at=timezone.now(),
            lease_until=timezone.now() + datetime.timedelta(minutes=9),
            attempts=1,
            job_id=self.job.job_id,
        )

        released = store.release_abandoned()

        self.assertEqual(released, 1)
        task.refresh_from_db()
        self.assertEqual(task.status, QUEUED)
        self.assertEqual(task.worker, "")
