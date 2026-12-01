"""How a scan's per-file tasks are ordered in the queue (1.6.0.14).

A scan of a large library queues one task per file, and django-q2's ORM broker
hands them out in the order they were written. A single large video therefore
blocks every photo behind it: the video takes minutes to decode, and the
timeline stays empty until it is done.

The order is set at enqueue time instead of by a maintenance script (the old
``tune_queue.py`` rewrote ``django_q_ormq`` after the fact):

- small files first, because they are queued as they are walked;
- a file of ``BIG_FILE_BYTES`` or more is held back, each one ``BIG_FILE_STEP``
  longer than the one before, up to ``BIG_FILE_MAX_DELAY``. django-q2 queues a
  task with a delay by taking it only after that many seconds.

The numbers are the ones ``tune_queue.py`` used, so an installation that tuned
its queue by hand gets the same shape from now on.
"""

from __future__ import annotations

import os

#: A file this large is held back: one decode of it can take minutes.
BIG_FILE_BYTES = 300 * 1024 * 1024

#: Each held-back file waits this much longer than the one before it.
BIG_FILE_STEP_SECONDS = 20

#: The longest a file is held back, however many large files a scan queued.
BIG_FILE_MAX_DELAY_SECONDS = 20 * 60

#: How many large files this scan already held back. A scan writes its tasks
#: from one loop, so this is the queue's own position; ``reset`` starts the
#: next scan over. A holder rather than a module-level int, so the functions
#: mutate it instead of rebinding a global.
_held_back = {"count": 0}


def reset() -> None:
    """Start the next scan's held-back files at the first step again."""
    _held_back["count"] = 0


def file_size(path: str) -> int | None:
    """The file's size in bytes, or None when it cannot be read."""
    try:
        return os.path.getsize(path)
    except OSError:
        return None


def delay_seconds(path: str) -> int | None:
    """How many seconds to hold back a task for ``path``, or None to queue it now.

    A file at or over ``BIG_FILE_BYTES`` waits one step longer than the previous
    such file of this scan, capped at ``BIG_FILE_MAX_DELAY_SECONDS``. A file
    whose size cannot be read is queued now: guessing is worse than trying.
    """
    size = file_size(path)
    if size is None or size < BIG_FILE_BYTES:
        return None
    delay = min(BIG_FILE_STEP_SECONDS * _held_back["count"], BIG_FILE_MAX_DELAY_SECONDS)
    _held_back["count"] += 1
    return delay
