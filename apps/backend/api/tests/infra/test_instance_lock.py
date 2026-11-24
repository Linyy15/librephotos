"""The data folder's lock when Windows refuses to open it.

The old start showed "[Errno 13] Permission denied" as it is; the start now
waits out a file another process is still releasing or a scanner is holding,
and otherwise says which file and what to try.
"""

from __future__ import annotations

import builtins
import os
import tempfile
import unittest
from typing import IO
from unittest.mock import patch

from librephotos import instance_lock

URL = "http://127.0.0.1:8000/"
REAL_OPEN = builtins.open


class LockOpenTest(unittest.TestCase):
    def test_an_open_denied_once_is_tried_again(self) -> None:
        with tempfile.TemporaryDirectory() as data_dir:
            calls = {"count": 0}

            def flaky(path: str, mode: str) -> IO[bytes]:
                calls["count"] += 1
                if calls["count"] == 1:
                    raise PermissionError(13, "Permission denied")
                return REAL_OPEN(path, mode)

            with (
                patch("librephotos.instance_lock.open", flaky),
                patch("librephotos.instance_lock.time.sleep") as sleep,
            ):
                lock = instance_lock.acquire(data_dir, URL)

            if lock is None:
                self.fail("the lock was not taken after the retry")
            self.assertEqual(sleep.call_count, 1)
            self.assertEqual(calls["count"], 2)
            lock.release()

    def test_a_persistent_denial_names_the_file(self) -> None:
        with tempfile.TemporaryDirectory() as data_dir:
            path = instance_lock.lock_path(data_dir)
            with (
                patch(
                    "librephotos.instance_lock.open",
                    side_effect=PermissionError(13, "Permission denied"),
                ),
                patch("librephotos.instance_lock.time.sleep") as sleep,
            ):
                with self.assertRaises(instance_lock.InstanceLockError) as caught:
                    instance_lock.acquire(data_dir, URL)

            self.assertEqual(caught.exception.path, path)
            self.assertEqual(sleep.call_count, instance_lock.LOCK_ATTEMPTS - 1)

    def test_the_message_names_the_file_in_both_languages(self) -> None:
        path = os.path.join("C:\\", "data", instance_lock.LOCK_NAME)
        for message in (
            instance_lock.lock_failure_message(path),
            instance_lock.lock_failure_message_zh(path),
        ):
            self.assertIn(path, message)
