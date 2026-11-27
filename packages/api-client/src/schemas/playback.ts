import { z } from "zod";

/** Where a user is in a video (1.6.0.33): the position, the length, when it was seen. */
export const PhotoPlaybackPosition = z.object({
  position_seconds: z.number(),
  duration_seconds: z.number(),
  updated_at: z.string().datetime().nullable(),
});
export type PhotoPlaybackPosition = z.infer<typeof PhotoPlaybackPosition>;

/** What the player reports: where it is, and how long the video runs. */
export const PhotoPlaybackReport = z.object({
  position_seconds: z.number().min(0),
  duration_seconds: z.number().min(0),
});
export type PhotoPlaybackReport = z.infer<typeof PhotoPlaybackReport>;
