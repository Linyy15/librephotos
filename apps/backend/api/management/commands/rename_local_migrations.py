"""Rename this fork's own migration records to their renumbered names.

Upstream 1.7.0 uses 0225 and 0226 for its own migrations, so this fork's five
moved to 0250-0254 (see the five files). A database migrated by 1.6.0.x recorded
the old names; without this step ``migrate`` either refuses the database as
newer than this release (``librephotos.E002``) or runs the operations again.

The rename is the whole step: the operations behind the old names are the same
ones behind the new ones, so nothing has to run. One transaction, five rows of
``django_migrations``, nothing else in the database is touched.

The standalone build runs this right before ``migrate`` (librephotos/standalone
``prepare_database``), so an upgrade needs no separate command; running it by
hand is the same thing and is safe to repeat.
"""

from __future__ import annotations

from django.core.management.base import BaseCommand, CommandParser
from django.db import connection, transaction
from django.db.migrations.recorder import MigrationRecorder

APP_LABEL = "api"
#: old name -> new name, both from this fork's own migration history.
RENAMES = {
    "0225_vault": "0250_vault",
    "0226_file_size": "0251_file_size",
    "0227_photo_file_modified": "0252_photo_file_modified",
    "0228_photoplayback": "0253_photoplayback",
    "0229_user_grid_layout": "0254_user_grid_layout",
}


def rename_records(*, apply: bool) -> tuple[list[tuple[str, str]], list[str]]:
    """Rename the records that are still under an old name.

    Returns the (old, new) pairs that were or would be renamed, and the new
    names that were under the new name already. Writes only with ``apply``.
    """
    recorder = MigrationRecorder(connection)
    if not recorder.has_table():
        return [], []
    existing = set(
        recorder.migration_qs.filter(app=APP_LABEL).values_list("name", flat=True)
    )
    todo = [(old, new) for old, new in RENAMES.items() if old in existing]
    done = [
        new for old, new in RENAMES.items() if new in existing and old not in existing
    ]
    clashes = [(old, new) for old, new in todo if new in existing]
    if clashes:
        # Both names recorded: the operations ran twice in an earlier attempt
        # (only possible if something applied the new name by hand). Renaming
        # would hide that, so say so and change nothing.
        raise RuntimeError(
            "both the old and the new name are recorded as applied: "
            + ", ".join(f"{old}/{new}" for old, new in clashes)
        )
    if apply and todo:
        with transaction.atomic():
            for old, new in todo:
                recorder.migration_qs.filter(app=APP_LABEL, name=old).update(name=new)
    return todo, done


class Command(BaseCommand):
    help = (
        "Rename this fork's 0225-0229 migration records to 0250-0254, so a "
        "database migrated by 1.6.0.x upgrades without re-running them. The "
        "standalone build does this itself before migrate."
    )

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument(
            "--apply",
            action="store_true",
            help="write the new names; without it, only report what would change",
        )

    def handle(self, *args: object, **options: object) -> None:
        apply = bool(options.get("apply"))
        try:
            todo, done = rename_records(apply=apply)
        except RuntimeError as error:
            self.stderr.write(str(error))
            return
        for old, new in todo:
            self.stdout.write(
                f"{'renamed' if apply else 'would rename'} {old} -> {new}"
            )
        for new in done:
            self.stdout.write(f"already renamed: {new}")
        if not todo and not done:
            self.stdout.write("no version records to rename")
        elif not apply and todo:
            self.stdout.write("dry run: pass --apply to rename the records")
