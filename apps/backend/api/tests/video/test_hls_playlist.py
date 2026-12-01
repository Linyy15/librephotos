"""An HLS playlist in the library (1.7.0.02).

A ``.m3u8`` is a playlist, not a video stream: the bytes behind it are the
segments beside it. Browsers other than Safari cannot play one, so the plan is
the one this build already has for every container it cannot play -- the
browser says it cannot (``playback_type`` names a type ``canPlayType`` rejects)
and ffmpeg converts the playlist into a stream the browser plays.

ffprobe reads a playlist too: it opens the segments and answers the codec, the
pixel format and the container (``hls``), so a scan indexes it like any video.
"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path
from types import SimpleNamespace

from django.test import SimpleTestCase

from api.mime import VIDEO_EXTENSIONS, mime_type
from api.photos import media_files
from api.video.playback import playback_type


class HlsPlaylistTest(SimpleTestCase):
    def test_the_extension_is_a_video(self) -> None:
        self.assertIn(".m3u8", VIDEO_EXTENSIONS)

    def test_it_goes_out_as_a_playlist_not_as_mp4(self) -> None:
        self.assertEqual(mime_type("playlist.m3u8"), "application/vnd.apple.mpegurl")

    def test_a_browser_is_told_it_cannot_play_the_container(self) -> None:
        photo = SimpleNamespace(
            video=True,
            video_codec="h264",
            video_pixel_format="yuv420p",
            video_container="hls",
        )

        answer = playback_type(photo)

        self.assertIsNotNone(answer)
        self.assertTrue(answer.startswith("video/hls"), answer)
        self.assertNotIn("video/mp4", answer)


class HlsSegmentTest(SimpleTestCase):
    def test_a_segment_beside_its_playlist_is_not_a_video_of_its_own(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            playlist = Path(folder, "clip.m3u8")
            segment = Path(folder, "clip000.ts")
            playlist.write_text("#EXTM3U\n", encoding="utf-8")
            segment.write_bytes(b"segment")

            self.assertTrue(media_files.is_hls_segment(str(segment)))
            self.assertFalse(media_files.is_valid_media(str(segment), None))

    def test_a_segment_without_a_playlist_stays_a_video(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            segment = Path(folder, "recording.ts")
            segment.write_bytes(b"segment")

            self.assertFalse(media_files.is_hls_segment(str(segment)))

    def test_another_files_segment_is_not_caught(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, "holiday.m3u8").write_text("#EXTM3U\n", encoding="utf-8")
            other = Path(folder, "clip000.ts")
            other.write_bytes(b"segment")

            self.assertFalse(media_files.is_hls_segment(str(other)))
            self.assertTrue(os.path.isdir(folder))
