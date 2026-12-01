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

from types import SimpleNamespace

from django.test import SimpleTestCase

from api.mime import VIDEO_EXTENSIONS, mime_type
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
