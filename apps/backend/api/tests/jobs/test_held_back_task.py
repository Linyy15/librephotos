"""A held-back task waits in the broker until its lock passes (1.6.0.14).

``enqueue_task(delay_seconds=...)`` pushes the queued row's lock into the
future; django-q2's ORM broker only hands out a task whose lock is in the past,
so a large video's task is not taken while the photos behind it are.
"""

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from django_q.models import OrmQ

from api.jobs.queue import enqueue_task, enqueue_task_later


def noop(*args: object, **kwargs: object) -> None:
    """A task that does nothing: what is queued is what the tests look at."""


class HeldBackTaskTest(TestCase):
    def test_a_delayed_task_is_not_takeable_yet(self):
        enqueue_task_later(noop, delay_seconds=600)
        queued = OrmQ.objects.get()
        self.assertGreater(queued.lock, timezone.now() + timedelta(minutes=5))

    def test_a_task_without_a_delay_is_takeable_at_once(self):
        enqueue_task(noop)
        queued = OrmQ.objects.get()
        self.assertLessEqual(queued.lock, timezone.now())

    def test_the_held_back_task_keeps_its_arguments(self):
        enqueue_task_later(noop, "an-argument", delay_seconds=60)
        queued = OrmQ.objects.get()
        self.assertIn("an-argument", queued.task.get("args", ()))
