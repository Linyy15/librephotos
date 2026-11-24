import { endpoints, largeFileKeys, type LargeFile } from "@librephotos/api-client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { apiClient } from "../api";

export type LargeFileOrder = "size" | "video_length" | "exif_timestamp";

/**
 * The Largest files view: pages of the library ordered by size, video length or
 * date taken, newest page appended as the reader asks for more.
 */
export const useLargeFilesQuery = (order: LargeFileOrder, desc: boolean, videosOnly: boolean) =>
  useInfiniteQuery({
    queryKey: largeFileKeys.list({ order, desc, videosOnly }),
    queryFn: ({ pageParam }) => endpoints.fetchLargeFiles(apiClient, { order, desc, videosOnly, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: last => {
      if (!last.next) return undefined;
      try {
        const page = new URL(last.next, "http://localhost").searchParams.get("page");
        return page ? Number(page) : undefined;
      } catch {
        return undefined;
      }
    },
  });

export type { LargeFile };
