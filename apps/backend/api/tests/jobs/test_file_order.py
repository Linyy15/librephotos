"""A large video does not block the photos behind it (1.6.0.14).

A scan queues one task per file and the ORM broker hands them out in order, so
one 2 GB video used to stall every photo queued after it. The order is now set
at enqueue time (``api.jobs.file_order``): a file of ``BIG_FILE_BYTES`` or more
is held back, each one a step later than the last, up to a cap.

The tests patch the threshold and the step down: a real 300 MB sparse file is
slow to create on Windows and the arithmetic is what matters here.
"""

import os
import tempfile
from unittest.mock import patch

from django.test import SimpleTestCase

from api.jobs import file_order

SMALL = 1024
BIG = 4096

# Read before the patches below replace them: the numbers the old tune_queue.py
# used, which a whole library's queue shape depends on.
PRODUCTION_NUMBERS = (
    file_order.BIG_FILE_BYTES,
    file_order.BIG_FILE_STEP_SECONDS,
    file_order.BIG_FILE_MAX_DELAY_SECONDS,
)


def make_file(directory: str, name: str, size: int) -> str:
    path = os.path.join(directory, name)
    with open(path, "wb") as handle:
        handle.truncate(size)
    return path


class DelaySecondsTest(SimpleTestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp(prefix="lp-file-order-")
        file_order.reset()
        # A threshold and a step small enough to write quickly; the rule under
        # test is the same at 300 MB / 20 s.
        for target in (
            patch.object(file_order, "BIG_FILE_BYTES", BIG),
            patch.object(file_order, "BIG_FILE_STEP_SECONDS", 20),
            patch.object(file_order, "BIG_FILE_MAX_DELAY_SECONDS", 100),
        ):
            target.start()
            self.addCleanup(target.stop)

    def tearDown(self):
        file_order.reset()

    def test_a_small_file_is_queued_at_once(self):
        self.assertIsNone(
            file_order.delay_seconds(make_file(self.root, "a.jpg", SMALL))
        )

    def test_a_file_whose_size_cannot_be_read_is_queued_at_once(self):
        self.assertIsNone(file_order.delay_seconds(os.path.join(self.root, "gone.jpg")))

    def test_the_first_large_file_is_held_back_less_than_the_next(self):
        first = file_order.delay_seconds(make_file(self.root, "a.mp4", BIG))
        second = file_order.delay_seconds(make_file(self.root, "b.mp4", BIG))
        self.assertEqual(first, 0)
        self.assertEqual(second, 20)

    def test_the_delay_is_capped(self):
        delays = [
            file_order.delay_seconds(make_file(self.root, f"{index}.mp4", BIG))
            for index in range(20)
        ]
        self.assertEqual(max(delays), 100)
        self.assertEqual(delays[-1], 100)

    def test_a_small_file_between_large_ones_does_not_use_a_step(self):
        first = file_order.delay_seconds(make_file(self.root, "a.mp4", BIG))
        small = file_order.delay_seconds(make_file(self.root, "b.jpg", SMALL))
        second = file_order.delay_seconds(make_file(self.root, "c.mp4", BIG))
        self.assertEqual(first, 0)
        self.assertIsNone(small)
        self.assertEqual(second, 20)

    def test_a_reset_starts_the_next_scan_over(self):
        path = make_file(self.root, "a.mp4", BIG)
        file_order.delay_seconds(path)
        file_order.delay_seconds(path)
        file_order.reset()
        self.assertEqual(file_order.delay_seconds(path), 0)

    def test_the_production_numbers_are_the_ones_the_old_script_used(self):
        self.assertEqual(PRODUCTION_NUMBERS, (300 * 1024 * 1024, 20, 20 * 60))
