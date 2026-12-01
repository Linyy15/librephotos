"""The fork's renumbered migrations keep a 1.6.0.x database upgradable.

Upstream 1.7.0 took 0225 and 0226 for its own migrations, so this fork's five
moved to 0250-0254. A database migrated by 1.6.0.x recorded the old names; the
records are renamed, not the operations re-run.

The test database itself has the new names applied (the suite migrated it), so
each case first removes them and records the old one, which is the state a
1.6.0.x database is in.
"""

from django.core.management import call_command
from django.db import connection
from django.db.migrations.recorder import MigrationRecorder
from django.test import TestCase

from api.management.commands import rename_local_migrations

RENAMES = rename_local_migrations.RENAMES


class RenameLocalMigrationsTest(TestCase):
    def setUp(self):
        self.recorder = MigrationRecorder(connection)
        self.pairs = list(RENAMES.items())

    def tearDown(self):
        # Put the suite's own history back: the new names applied, no old ones.
        names = [old for old, _ in self.pairs] + [new for _, new in self.pairs]
        self.recorder.migration_qs.filter(app="api", name__in=names).delete()
        for _, new in self.pairs:
            self.recorder.record_applied("api", new)

    def _as_160(self, pair: tuple[str, str]) -> None:
        """Leave exactly one pair in the 1.6.0.x state: old name, no new name."""
        old, new = pair
        self.recorder.migration_qs.filter(app="api", name=new).delete()
        self.recorder.record_applied("api", old)

    def _names(self) -> set[str]:
        return set(
            self.recorder.migration_qs.filter(app="api").values_list("name", flat=True)
        )

    def test_an_old_name_is_renamed(self):
        self._as_160(("0225_vault", "0250_vault"))
        todo, _ = rename_local_migrations.rename_records(apply=True)
        self.assertIn(("0225_vault", "0250_vault"), todo)
        names = self._names()
        self.assertIn("0250_vault", names)
        self.assertNotIn("0225_vault", names)

    def test_a_dry_run_changes_nothing(self):
        self._as_160(("0226_file_size", "0251_file_size"))
        rename_local_migrations.rename_records(apply=False)
        self.assertIn("0226_file_size", self._names())

    def test_running_it_twice_is_harmless(self):
        self._as_160(("0227_photo_file_modified", "0252_photo_file_modified"))
        rename_local_migrations.rename_records(apply=True)
        todo, done = rename_local_migrations.rename_records(apply=True)
        self.assertEqual([], todo)
        self.assertIn("0252_photo_file_modified", done)

    def test_a_database_with_neither_name_is_left_alone(self):
        self.recorder.migration_qs.filter(
            app="api", name__in=["0229_user_grid_layout", "0254_user_grid_layout"]
        ).delete()
        todo, _ = rename_local_migrations.rename_records(apply=False)
        self.assertNotIn(
            ("0229_user_grid_layout", "0254_user_grid_layout"), todo
        )

    def test_the_command_renames(self):
        self._as_160(("0229_user_grid_layout", "0254_user_grid_layout"))
        call_command("rename_local_migrations", "--apply")
        self.assertIn("0254_user_grid_layout", self._names())
