"""Scan failures are counted by kind, so the job page groups them (#123).

``result["error_kinds"]`` holds one count per kind — missing, unsupported,
unreadable, retry — next to the flat ``errors`` list the page used to show as
a wall of text. The classification follows the exception first (a
``FileNotFoundError`` is missing, a ``PermissionError`` unreadable) and the
message second, which is all a probe or a decoder leaves.
"""

import errno

from django.test import SimpleTestCase, TestCase

from api.directory_watcher.utils import (
    classify_scan_error,
    record_item_error,
    update_scan_counter,
)
from api.models import LongRunningJob
from api.tests.utils import create_test_job, create_test_user


class ClassifyScanErrorTest(SimpleTestCase):
    def test_a_file_that_is_gone_is_missing(self):
        self.assertEqual(
            classify_scan_error(FileNotFoundError(2, "No such file")), "missing"
        )

    def test_a_refused_read_is_unreadable(self):
        self.assertEqual(
            classify_scan_error(PermissionError(13, "Access is denied")), "unreadable"
        )

    def test_another_os_error_is_unreadable(self):
        # A dropped share, an I/O error, a full disk: the disk said no.
        self.assertEqual(
            classify_scan_error(OSError(errno.EIO, "I/O error")), "unreadable"
        )
        self.assertEqual(
            classify_scan_error(OSError(errno.ENOSPC, "No space left")), "unreadable"
        )

    def test_a_format_the_build_cannot_read_is_unsupported(self):
        self.assertEqual(
            classify_scan_error(ValueError("unknown format")), "unsupported"
        )
        self.assertEqual(
            classify_scan_error(UnicodeDecodeError("utf-8", b"", 0, 1, "bad")),
            "unsupported",
        )

    def test_anything_else_is_worth_a_retry(self):
        self.assertEqual(classify_scan_error(RuntimeError("probe timed out")), "retry")
        self.assertEqual(classify_scan_error(None), "retry")

    def test_a_message_classifies_what_the_class_cannot(self):
        self.assertEqual(
            classify_scan_error("Permission denied while opening"), "unreadable"
        )
        self.assertEqual(classify_scan_error("cannot decode image"), "unsupported")
        self.assertEqual(classify_scan_error("No such file or directory"), "missing")
        self.assertEqual(classify_scan_error("ffprobe said something odd"), "retry")


class RecordItemErrorTest(SimpleTestCase):
    def test_each_failure_adds_one_to_its_kind(self):
        result = {}
        record_item_error(result, "a.jpg: missing", 10, "missing")
        record_item_error(result, "b.jpg: missing", 10, "missing")
        record_item_error(result, "c.jpg: unreadable", 10, "unreadable")
        self.assertEqual(result["error_count"], 3)
        self.assertEqual(result["error_kinds"], {"missing": 2, "unreadable": 1})

    def test_the_kind_defaults_to_retry(self):
        result = {}
        record_item_error(result, "a.jpg: odd", 10)
        self.assertEqual(result["error_kinds"], {"retry": 1})

    def test_the_flat_error_list_stays_capped(self):
        result = {}
        for index in range(150):
            record_item_error(result, f"{index}.jpg: missing", 200, "missing")
        self.assertEqual(len(result["errors"]), 100)
        self.assertEqual(result["error_kinds"], {"missing": 150})
        self.assertEqual(result["error_count"], 150)


class UpdateScanCounterTest(TestCase):
    def setUp(self):
        self.job = create_test_job(
            started_by=create_test_user(),
            job_type=LongRunningJob.JOB_SCAN_PHOTOS,
            progress_target=10,
        )

    def test_the_kind_reaches_the_job_result(self):
        update_scan_counter(
            self.job.job_id, failed=True, error="a.jpg: denied", error_kind="unreadable"
        )
        self.job.refresh_from_db()
        self.assertEqual(self.job.result["error_kinds"], {"unreadable": 1})
        self.assertEqual(self.job.result["error_count"], 1)

    def test_without_a_kind_the_failure_counts_as_a_retry(self):
        update_scan_counter(self.job.job_id, failed=True, error="a.jpg: odd")
        self.job.refresh_from_db()
        self.assertEqual(self.job.result["error_kinds"], {"retry": 1})
