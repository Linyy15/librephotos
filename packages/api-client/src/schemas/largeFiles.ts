import { z } from "zod";
import { IntegerId, PageFields } from "./common";

/**
 * The Largest files view (`GET /large-files/`): the library ordered by file
 * size, video length or date taken, which no other list does because they
 * group by day. `size` is null for a file the scan has not measured yet.
 */
export const LargeFile = z.object({
  id: z.string(),
  image_hash: z.string(),
  name: z.string(),
  size: z.number().nullable(),
  video: z.boolean(),
  video_length: z.number().nullable(),
  exif_timestamp: z.string().nullable(),
});
export type LargeFile = z.infer<typeof LargeFile>;

export const LargeFilePage = z.object({ ...PageFields, results: z.array(LargeFile) });
export type LargeFilePage = z.infer<typeof LargeFilePage>;

export const LargeFileQuery = z.object({
  order: z.enum(["size", "video_length", "exif_timestamp"]),
  desc: z.boolean(),
  videosOnly: z.boolean(),
  page: IntegerId.optional(),
});
export type LargeFileQuery = z.infer<typeof LargeFileQuery>;
