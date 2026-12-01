"""Add the out-of-library marker: a photo kept on disk but not in the library."""

from __future__ import annotations

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("api", "0247_thumbnail_revision")]

    operations = [
        migrations.AddField(
            model_name="photo",
            name="out_of_library",
            field=models.BooleanField(default=False, db_index=True),
        ),
        migrations.AddField(
            model_name="photo",
            name="out_of_library_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
