"""The queue's depth is visible to the job page (``/api/rqavailable/``).

The job page used to show only "the queue is busy"; how much waited behind the
running job took a maintenance script (``inspect_queue.py``). The answer now
carries ``queue_waiting`` and ``queue_by_type``, read from the native queue.
"""

from django.test import TestCase
from rest_framework.test import APIClient

from api.jobs import store
from api.jobs.queue import QueueDepth, queue_depth
from api.models import LongRunningJob
from api.models.task_queue import QueuedTask
from api.tests.utils import create_test_job, create_test_user

URL = "/api/rqavailable/"


def enqueue(job_id: str | None = None) -> None:
    """Queue a task the way ``enqueue_job`` does, carrying ``job_id`` when given."""
    task = store.add("api.not_in_this_release.task")
    assert task is not None
    if job_id is not None:
        QueuedTask.objects.filter(pk=task.pk).update(job_id=job_id)


class QueueDepthTest(TestCase):
    def test_an_empty_queue_has_no_depth(self):
        self.assertEqual(queue_depth(), QueueDepth(waiting=0, by_type={}))

    def test_each_queued_task_counts(self):
        user = create_test_user()
        job = create_test_job(started_by=user, job_type=LongRunningJob.JOB_SCAN_PHOTOS)
        enqueue(str(job.job_id))
        depth = queue_depth()
        self.assertEqual(depth.waiting, 1)
        self.assertEqual(depth.by_type, {str(LongRunningJob.JOB_SCAN_PHOTOS): 1})

    def test_the_depth_groups_tracked_tasks_by_type(self):
        user = create_test_user()
        scan = create_test_job(started_by=user, job_type=LongRunningJob.JOB_SCAN_PHOTOS)
        tags = create_test_job(
            started_by=user, job_type=LongRunningJob.JOB_GENERATE_TAGS
        )
        enqueue(str(scan.job_id))
        enqueue(str(scan.job_id))
        enqueue(str(tags.job_id))
        depth = queue_depth()
        self.assertEqual(depth.waiting, 3)
        self.assertEqual(
            depth.by_type,
            {
                str(LongRunningJob.JOB_SCAN_PHOTOS): 2,
                str(LongRunningJob.JOB_GENERATE_TAGS): 1,
            },
        )

    def test_a_task_without_a_job_row_counts_but_has_no_type(self):
        enqueue()
        depth = queue_depth()
        self.assertEqual(depth.waiting, 1)
        self.assertEqual(depth.by_type, {})

    def test_a_task_of_an_unknown_job_counts_but_has_no_type(self):
        enqueue("00000000-0000-4000-8000-000000000000")
        depth = queue_depth()
        self.assertEqual(depth.waiting, 1)
        self.assertEqual(depth.by_type, {})

    def test_a_running_task_is_not_waiting(self):
        task = store.add("api.not_in_this_release.task")
        assert task is not None
        store.claim("worker", [task.queue])
        self.assertEqual(queue_depth(), QueueDepth(waiting=0, by_type={}))


class QueueAvailabilityViewTest(TestCase):
    def setUp(self):
        self.user = create_test_user()
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_the_answer_carries_the_depth(self):
        job = create_test_job(
            started_by=self.user, job_type=LongRunningJob.JOB_SCAN_PHOTOS
        )
        enqueue(str(job.job_id))
        answer = self.client.get(URL).json()
        self.assertTrue(answer["status"])
        self.assertEqual(answer["queue_waiting"], 1)
        self.assertEqual(
            answer["queue_by_type"], {str(LongRunningJob.JOB_SCAN_PHOTOS): 1}
        )

    def test_an_empty_queue_answers_zero(self):
        answer = self.client.get(URL).json()
        self.assertEqual(answer["queue_waiting"], 0)
        self.assertEqual(answer["queue_by_type"], {})
