import { z } from "zod";
import { IntegerId, PageFields } from "./common";

/**
 * The Largest files view (`GET /large-files/`): the library ordered by file
 * size, video length or time, which no other list does because they group by
 * day. `size` is null for a file the scan has not measured yet. `time` is
 * what the list shows and orders by when `order` is `exif_timestamp`:
 * the capture time, else the file's modification time, else when it was
 * imported; `time_source` says which (1.6.0.24).
 */
export const LargeFile = z.object({
  id: z.string(),
  image_hash: z.string(),
  name: z.string(),
  size: z.number().nullable(),
  video: z.boolean(),
  video_length: z.number().nullable(),
  exif_timestamp: z.string().nullable(),
  time: z.string().nullable(),
  time_source: z.enum(["exif", "modified", "added"]),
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
