"""Voting over a video's frames (1.6.0.82)."""

from unittest import mock

from django.test import SimpleTestCase

from api.search.video_frame_tags import MIN_VOTES, SAMPLE_POINTS, tags_from_frames, vote


class VoteTest(SimpleTestCase):
    def test_a_label_needs_enough_frames(self):
        self.assertEqual(
            ["beach"], vote([["beach", "sunset"], ["beach"], ["beach", "dog"]])
        )

    def test_the_order_is_most_seen_first(self):
        self.assertEqual(
            ["beach", "sunset"], vote([["beach", "sunset"], ["sunset"], ["beach"]])
        )

    def test_a_single_frame_never_votes_for_anything(self):
        self.assertEqual([], vote([["beach"], ["dog"]]))

    def test_the_minimum_is_two_of_three(self):
        self.assertEqual(2, MIN_VOTES)
        self.assertEqual(3, len(SAMPLE_POINTS))


class TagsFromFramesTest(SimpleTestCase):
    def test_it_votes_across_the_frames_it_could_read(self):
        def tag(_path, _seconds, target, transfer=None):
            with open(target, "wb") as handle:
                handle.write(b"jpeg")

        frames = [["beach", "sunset"], ["beach"], ["beach", "dog"]]
        with (
            mock.patch("api.search.video_frame_tags.os.path.exists", return_value=True),
            mock.patch("api.video.frames.grab_frame", tag),
            mock.patch(
                "api.search.video_frame_tags.create_clip_embeddings",
                side_effect=[(None, None, [tags]) for tags in frames],
            ),
        ):
            self.assertEqual(["beach"], tags_from_frames("clip.mp4", 60.0))

    def test_a_clip_without_a_length_gives_nothing(self):
        self.assertIsNone(tags_from_frames("clip.mp4", 0))

    def test_a_missing_file_gives_nothing(self):
        with mock.patch(
            "api.search.video_frame_tags.os.path.exists", return_value=False
        ):
            self.assertIsNone(tags_from_frames("missing.mp4", 60.0))

    def test_frames_that_cannot_be_read_leave_the_cover_tags_alone(self):
        with (
            mock.patch("api.search.video_frame_tags.os.path.exists", return_value=True),
            mock.patch(
                "api.video.frames.grab_frame",
                side_effect=__import__(
                    "api.video.frames", fromlist=["FrameError"]
                ).FrameError("no"),
            ),
        ):
            self.assertIsNone(tags_from_frames("broken.mp4", 60.0))

    def test_one_readable_frame_is_not_enough_to_vote(self):
        def tag(_path, _seconds, target, transfer=None):
            with open(target, "wb") as handle:
                handle.write(b"jpeg")

        with (
            mock.patch("api.search.video_frame_tags.os.path.exists", return_value=True),
            mock.patch("api.video.frames.grab_frame", tag),
            mock.patch(
                "api.search.video_frame_tags.create_clip_embeddings",
                side_effect=[
                    (None, None, ["beach"]),
                    Exception("sidecar down"),
                    Exception("down"),
                ],
            ),
        ):
            self.assertIsNone(tags_from_frames("clip.mp4", 60.0))
