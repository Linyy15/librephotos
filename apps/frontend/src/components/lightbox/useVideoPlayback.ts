import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePhotoPlaybackQuery, useSavePhotoPlayback } from "../../api_client/playback/hooks";
import { useKeyedState } from "../../hooks/useKeyedState";
import { initialPlayback, nextPlayback, type VideoPlaybackEvent } from "./videoPlayback";
import { canSeek } from "./videoStart";

/** The player's state for the video at `url`; a new url starts loading in the render that shows it. */
export function useVideoPlaybackState(url: string) {
  const [playback, update] = useKeyedState(url, initialPlayback);
  const dispatch = useCallback((event: VideoPlaybackEvent) => update(state => nextPlayback(state, event)), [update]);
  return [playback, dispatch] as const;
}

/** A stored place worth continuing from, offered once when the video opens. */
export type PlaybackResume = { seconds: number };

// Below this a video is effectively at its start, and this close to its end it
// is finished (the backend's FINISHED_SECONDS is stricter: a record that says
// "watched" at all). Either way "continue at ..." would be noise.
const RESUME_MIN_SECONDS = 10;
const FINISHED_MARGIN_SECONDS = 10;

/** How often a playing video reports its position (1.6.0.33). */
const REPORT_EVERY_MS = 5000;

/**
 * How long the "continue at 12:34" note stays up before it hides itself.
 */
const RESUME_NOTE_MS = 8000;

/**
 * A video's stored position (1.6.0.33): what the player reads when it opens,
 * and what it reports while it plays.
 *
 * The report is throttled to one in `REPORT_EVERY_MS` and forced on pause, on
 * end and when the player goes away, so the other device reads at most five
 * seconds behind. The offer to continue comes from the first read only: the
 * player's own reports would keep refreshing the position, and the note is for
 * the person who just opened the video, not for the timer.
 */
export function useVideoPlayback(videoRef: React.RefObject<HTMLVideoElement | null>, photoId: string | undefined) {
  const { data: stored } = usePhotoPlaybackQuery(photoId);
  const { mutate: savePosition } = useSavePhotoPlayback();

  const [resume, setResume] = useState<PlaybackResume | null>(null);
  const offeredFor = useRef<string | null>(null);
  const latest = useRef<{ position: number; duration: number }>({ position: 0, duration: 0 });
  const lastSentAt = useRef(0);

  useEffect(() => {
    if (!photoId || !stored) return;
    if (offeredFor.current === photoId) return;
    offeredFor.current = photoId;
    const { position_seconds, duration_seconds } = stored;
    const worthOffering =
      position_seconds >= RESUME_MIN_SECONDS &&
      (duration_seconds <= 0 || position_seconds <= duration_seconds - FINISHED_MARGIN_SECONDS);
    if (!worthOffering) return;
    setResume({ seconds: position_seconds });
    const timer = setTimeout(() => setResume(null), RESUME_NOTE_MS);
    return () => clearTimeout(timer);
  }, [photoId, stored]);

  const report = useCallback(
    (position: number, duration: number, force: boolean) => {
      if (!photoId || duration <= 0) return;
      // While the offer to continue is up, the stored position is not this
      // playback's to take: the first ticks of an autoplay would overwrite
      // the place the offer is still offering before anyone answers it.
      if (resume !== null) return;
      latest.current = { position, duration };
      const now = Date.now();
      if (!force && now - lastSentAt.current < REPORT_EVERY_MS) return;
      lastSentAt.current = now;
      savePosition({ photoId, position, duration });
    },
    [photoId, savePosition, resume]
  );

  const onTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    report(video.currentTime, video.duration || 0, false);
  }, [videoRef, report]);

  /** A pause is a checkpoint the viewer chose: it is always reported at once. */
  const onPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    report(video.currentTime, video.duration || 0, true);
  }, [videoRef, report]);

  /** The end is the position a finished video should read back. */
  const onEnded = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    report(video.duration || latest.current.duration, video.duration || 0, true);
  }, [videoRef, report]);

  // The player going away (another photo, the lightbox closed): the last
  // known position goes out too, so at most one throttle window is lost.
  // A tab closed without an event loses that window; five seconds of a film
  // is a price a PUT-free sendBeacon cannot avoid.
  useEffect(
    () => () => {
      const { position, duration } = latest.current;
      if (photoId && duration > 0) {
        savePosition({ photoId, position, duration });
      }
    },
    [photoId, savePosition]
  );

  /** Continue from the offered place; the note goes whatever the stream can do. */
  const continueFrom = useCallback(() => {
    const video = videoRef.current;
    setResume(null);
    if (video && canSeek(video)) video.currentTime = resume?.seconds ?? 0;
  }, [videoRef, resume]);

  return { resume, onTimeUpdate, onPause, onEnded, continueFrom };
}
