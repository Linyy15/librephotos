from __future__ import annotations

import json
import sqlite3
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.test import SimpleTestCase

from librephotos import check


def _make_db(path: Path) -> None:
    conn = sqlite3.connect(str(path))
    conn.execute("CREATE TABLE api_photo (id INTEGER PRIMARY KEY)")
    conn.execute("CREATE TABLE auth_user (id INTEGER PRIMARY KEY)")
    conn.execute("CREATE TABLE api_album (id INTEGER PRIMARY KEY)")
    conn.executemany("INSERT INTO api_photo VALUES (?)", [(1,), (2,), (3,)])
    conn.execute("INSERT INTO auth_user VALUES (1)")
    conn.commit()
    conn.close()


class CheckTest(SimpleTestCase):
    def test_reports_missing_data_dir(self):
        self.assertEqual(check.run("/nonexistent-dir-xyz"), 2)

    def test_counts_existing_tables(self):

        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp)
            (data / "db").mkdir()
            _make_db(data / "db" / "librephotos.sqlite3")
            self.assertEqual(check.run(str(data)), 0)

    def test_missing_database_is_not_started_yet(self):

        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(check.run(tmp), 0)

    def test_reads_version_from_local_version_txt(self):

        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "LOCAL_VERSION.txt").write_text("1.6.0.21", encoding="utf-8")
            self.assertEqual(check._read_version(Path(tmp)), "1.6.0.21")

    def test_reads_version_from_build_info_json(self):

        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "build_info.json").write_text(
                json.dumps({"version": "1.6.0.21"}), encoding="utf-8"
            )
            self.assertEqual(check._read_version(Path(tmp)), "1.6.0.21")

    def test_low_free_space_marks_failure(self):

        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp)
            (data / "db").mkdir()
            _make_db(data / "db" / "librephotos.sqlite3")
            with patch.object(check, "_free_gb", return_value=0.5):
                self.assertEqual(check.run(str(data)), 1)

    def test_a_local_build_says_updates_are_manual(self):
        import contextlib
        import io
        import tempfile

        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp) / "data"
            (data / "db").mkdir(parents=True)
            _make_db(data / "db" / "librephotos.sqlite3")
            root = Path(tmp) / "root"
            root.mkdir()
            (root / "LOCAL_VERSION.txt").write_text("1.6.0.30", encoding="utf-8")
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                check.run(str(data), str(root))
        self.assertIn("Update path : manual (local build", out.getvalue())

    def test_an_official_version_says_nothing_about_manual_updates(self):
        import contextlib
        import io
        import tempfile

        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp) / "data"
            (data / "db").mkdir(parents=True)
            _make_db(data / "db" / "librephotos.sqlite3")
            root = Path(tmp) / "root"
            root.mkdir()
            (root / "LOCAL_VERSION.txt").write_text("1.6.0", encoding="utf-8")
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                check.run(str(data), str(root))
        self.assertNotIn("Update path", out.getvalue())
