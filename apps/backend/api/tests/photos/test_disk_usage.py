"""The library's disks (``GET /api/library/disk-usage/``).

One row per volume that holds one of the roots (#123), so the sidebar's
storage card shows the real capacity of the photo disk without a Node
helper reading drive letters on the machine. A disk that cannot be read
now — a removable drive that is unplugged, a folder that went missing —
answers ``available: false`` with no numbers, and the card greys them out.
"""

import os
import shutil
import tempfile
import unittest

from django.test import TestCase
from rest_framework.test import APIClient

from api.photos.disk_usage import library_disk_usage
from api.tests.utils import create_test_library_folder, create_test_user

URL = "/api/library/disk-usage/"


class LibraryDiskUsageTestBase(TestCase):
    def setUp(self):
        self.root = os.path.normpath(tempfile.mkdtemp(prefix="lp-diskusage-"))
        self.addCleanup(shutil.rmtree, self.root, ignore_errors=True)
        self.main = self.folder("photos")
        self.client = APIClient()

    def folder(self, *parts):
        path = os.path.join(self.root, *parts)
        os.makedirs(path, exist_ok=True)
        return path

    def disks_of(self, user):
        self.client.force_authenticate(user=user)
        response = self.client.get(URL)
        self.assertEqual(response.status_code, 200, response.content[:300])
        return response.json()["disks"]


class LibraryDiskUsageTest(LibraryDiskUsageTestBase):
    def test_a_disk_answers_its_real_capacity(self):
        user = create_test_user(scan_directory=self.main)
        disks = self.disks_of(user)
        self.assertEqual(len(disks), 1)
        disk = disks[0]
        self.assertTrue(disk["available"])
        self.assertEqual(disk["path"], self.main)
        self.assertGreater(disk["total_storage"], 0)
        self.assertGreaterEqual(disk["used_storage"], 0)
        self.assertGreaterEqual(disk["free_storage"], 0)
        self.assertLessEqual(
            disk["used_storage"] + disk["free_storage"], disk["total_storage"]
        )

    def test_the_volume_is_the_drive_or_the_root_path(self):
        # A drive letter where roots have one, the root path itself elsewhere.
        user = create_test_user(scan_directory=self.main)
        disks = self.disks_of(user)
        drive, _ = os.path.splitdrive(self.main)
        if drive:
            self.assertEqual(disks[0]["volume"], drive.upper())
        else:
            self.assertEqual(disks[0]["volume"], self.main)

    def test_two_roots_on_one_disk_answer_one_row(self):
        user = create_test_user(scan_directory=self.main)
        create_test_library_folder(user, self.folder("videos"))
        disks = self.disks_of(user)
        self.assertEqual(len(disks), 1)
        self.assertEqual(disks[0]["path"], self.main)

    def test_an_unreadable_root_answers_no_numbers(self):
        user = create_test_user(scan_directory=os.path.join(self.root, "unplugged"))
        disks = self.disks_of(user)
        self.assertEqual(len(disks), 1)
        self.assertEqual(disks[0]["available"], False)
        self.assertIsNone(disks[0]["total_storage"])
        self.assertIsNone(disks[0]["used_storage"])
        self.assertIsNone(disks[0]["free_storage"])

    def test_a_user_without_a_scan_directory_has_no_disks(self):
        user = create_test_user(scan_directory="")
        self.assertEqual(self.disks_of(user), [])

    def test_each_user_reads_only_their_own_disks(self):
        own = create_test_user(scan_directory=self.main)
        other = create_test_user(scan_directory=self.folder("bens"))
        self.assertEqual(
            [disk["path"] for disk in self.disks_of(own)],
            [self.main],
        )
        self.assertEqual(
            [disk["path"] for disk in self.disks_of(other)],
            [os.path.join(self.root, "bens")],
        )
        self.assertEqual(
            [disk["path"] for disk in library_disk_usage(own)],
            [self.main],
        )

    def test_a_folder_of_another_users_library_is_not_a_disk_of_mine(self):
        other = create_test_user(scan_directory=self.folder("bens"))
        create_test_library_folder(other, self.main)
        user = create_test_user(scan_directory=self.main)
        # The same volume twice, once through each user's root.
        self.assertEqual([disk["path"] for disk in self.disks_of(user)], [self.main])
        self.assertEqual(
            [disk["path"] for disk in library_disk_usage(other)],
            [os.path.join(self.root, "bens")],
        )


class WindowsUnreadableRootsTest(LibraryDiskUsageTestBase):
    """Drive letters group the roots of a drive that is gone.

    POSIX cannot name the device of a path it cannot stat, so an unreadable
    root groups with nothing but itself there.
    """

    @unittest.skipUnless(
        os.name == "nt", "drive letters group unreadable roots on Windows only"
    )
    def test_two_unreadable_roots_of_one_drive_answer_one_row(self):
        user = create_test_user(scan_directory=os.path.join(self.root, "unplugged"))
        create_test_library_folder(user, os.path.join(self.root, "unplugged", "sub"))
        disks = self.disks_of(user)
        self.assertEqual(len(disks), 1)
        self.assertEqual(disks[0]["available"], False)
