"""Join this fork's migrations back onto upstream's chain.

Upstream 1.7.0 ends the api chain at ``0247_thumbnail_revision``; this fork's
own five (renumbered to 0250-0254 because upstream took 0225 and 0226) hang off
``0224_error_report``, which every database that ran 1.6.0.x has applied. Two
leaf nodes are legal for ``migrate`` but leave a graph no new migration can be
built on, and a schema roll-back test that walks the graph sees a state where
both halves are half applied.

Depending on both leaves makes the app linear again. The migration itself does
nothing: the tables and columns it stands between exist already.
"""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0247_thumbnail_revision"),
        ("api", "0254_user_grid_layout"),
    ]

    operations: list = []
