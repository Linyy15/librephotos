"""``GET/POST /api/db-backup/`` (1.6.0.60): the database backups, and one now."""

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAdminUser
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from api.jobs.db_backup_job import backup_files, ensure_daily_schedule, run_backup
from api.serializers.db_backup import DatabaseBackupResponse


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
