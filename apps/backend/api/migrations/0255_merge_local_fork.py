"""Join this fork's migrations back onto upstream's chain.

Upstream 1.7.0 ends the api chain at 0247_thumbnail_revision while this fork's
own migrations (0250_vault .. 0254_user_grid_layout, renumbered from 0225-0229
because upstream took those numbers) hang off 0224_error_report. That is two
leaf nodes: ``migrate`` refuses to plan anything until they are joined.

This migration depends on both leaves and does nothing to the schema. It is the
Django answer to a merged migration graph, and it keeps the fork's migrations
honest: they do not depend on anything upstream added in 1.7.0, they only have
to run after it when both are present.
"""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0247_thumbnail_revision"),
        ("api", "0254_user_grid_layout"),
    ]

    operations: list = []
