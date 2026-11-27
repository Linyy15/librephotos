import { endpoints, photoKeys, type PhotoPlaybackPosition } from "@librephotos/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../api";

/** What the player reports: where it is, and how long the video runs. */
export type PlaybackReport = Readonly<{ position: number; duration: number }>;

/**
 * Where the user is in a video (1.6.0.33), read once when the video opens.
 *
 * `staleTime: Infinity`: the position is read at open, not polled, and the
 * player's own reports keep the cache up to date instead.
 */
export function usePhotoPlaybackQuery(photoId: string | undefined) {
  return useQuery({
    queryKey: photoKeys.playback(photoId ?? ""),
    queryFn: () => endpoints.fetchPhotoPlayback(apiClient, photoId ?? ""),
    enabled: photoId !== undefined,
    staleTime: Infinity,
  });
}

/**
 * Report where the player is. Fire-and-forget: the call returns a promise the
 * caller may discard, a failure is swallowed here (a stored position is
 * background telemetry, never worth a toast), and a success writes the cache
 * the open video reads, so the history page and a reopening player agree.
 */
export function useSavePhotoPlayback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ photoId, position, duration }: PlaybackReport & { photoId: string }) =>
      endpoints.savePhotoPlayback(apiClient, photoId, {
        position_seconds: position,
        duration_seconds: duration,
      }),
    // A position that could not be stored is not the user's problem: the
    // video keeps playing either way.
    onError: () => {},
    onSuccess: (saved: PhotoPlaybackPosition, { photoId }) => {
      queryClient.setQueryData(photoKeys.playback(photoId), saved);
    },
  });
}
