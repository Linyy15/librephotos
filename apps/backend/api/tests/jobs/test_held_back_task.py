"""A held-back task waits in the queue until its ``run_after`` passes (1.6.0.14).

``enqueue_task_later`` pushes the queued row's ``run_after`` into the future;
the native queue hands out a task only once it is due, so a large video's task
is not taken while the photos behind it are.
"""

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from api.jobs import store
from api.jobs.queue import enqueue_task, enqueue_task_later
from api.models.task_queue import QueuedTask


def noop(*args: object, **kwargs: object) -> None:
    """A task that does nothing: what is queued is what the tests look at."""


class HeldBackTaskTest(TestCase):
    def test_a_delayed_task_is_not_takeable_yet(self):
        enqueue_task_later(noop, delay_seconds=600)
        queued = QueuedTask.objects.get()
        self.assertGreater(queued.run_after, timezone.now() + timedelta(minutes=5))
        self.assertIsNone(store.claim("worker", [queued.queue]))

    def test_a_task_without_a_delay_is_takeable_at_once(self):
        enqueue_task(noop)
        queued = QueuedTask.objects.get()
        self.assertLessEqual(queued.run_after, timezone.now())
        self.assertIsNotNone(store.claim("worker", [queued.queue]))

    def test_the_held_back_task_keeps_its_arguments(self):
        enqueue_task_later(noop, "an-argument", delay_seconds=60)
        queued = QueuedTask.objects.get()
        self.assertEqual(["an-argument"], queued.args)
