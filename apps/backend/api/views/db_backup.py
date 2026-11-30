"""``/api/db-backup/`` (1.6.0.60): the database backups, and one now.

1.6.0.75 adds ``/api/db-backup/export/``: the copy that leaves the machine.
"""

from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import IsAdminUser
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from api.drf.params import parse_body
from api.jobs.db_backup_job import backup_files, ensure_daily_schedule, run_backup
from api.photos.backup_export import export_backup
from api.serializers.db_backup import DatabaseBackupResponse
from api.serializers.db_backup_export import (
    ExportBackupRequest,
    ExportBackupResponse,
)


class DatabaseBackupView(APIView):
    """The SQLite backups of this install, and one made now.

    Staff only: a backup is a copy of every user's data. Reading it also makes
    sure the daily backup is scheduled, so an install that was never looked at
    still gets one. Nothing to back up (PostgreSQL, or no database file yet)
    says so in ``message`` instead of failing.
    """

    permission_classes = (IsAdminUser,)

    @extend_schema(responses=DatabaseBackupResponse)
    def get(self, request: Request, format: str | None = None) -> Response:
        ensure_daily_schedule()
        return Response(self._answer(""))

    @extend_schema(request=None, responses=DatabaseBackupResponse)
    def post(self, request: Request, format: str | None = None) -> Response:
        ensure_daily_schedule()
        return Response(self._answer(run_backup()))

    def _answer(self, message: str) -> dict:
        backups = backup_files()
        return {
            "message": message,
            "backups": [
                {
                    "name": entry.name,
                    "size_bytes": entry.size_bytes,
                    "created_at": entry.created_at,
                }
                for entry in backups
            ],
        }


class DatabaseBackupExportView(APIView):
    """Copy a backup into a folder the user names: a USB drive, another disk.

    Staff only, like the backups themselves: the file holds every user's data. The daily
    backup stays on this machine, which is worth nothing the day the disk fails, so this is
    the step that takes it somewhere else.
    """

    permission_classes = (IsAdminUser,)

    @extend_schema(request=ExportBackupRequest, responses=ExportBackupResponse)
    def post(self, request: Request, format: str | None = None) -> Response:
        payload = parse_body(request, ExportBackupRequest)
        try:
            path, size = export_backup(
                payload["target_dir"], payload.get("name") or None
            )
        except ValueError as error:
            raise serializers.ValidationError({"target_dir": [str(error)]}) from error
        return Response(
            {
                "message": f"Copied to {path}",
                "path": str(path),
                "size_bytes": size,
            }
        )
