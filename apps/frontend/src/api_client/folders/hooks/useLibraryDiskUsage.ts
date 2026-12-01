import { endpoints, folderKeys, POLL_IDLE_MS } from "@librephotos/api-client";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../api";

/**
 * The disks the signed-in user's library lives on, one row per volume, for the sidebar's storage
 * card. On the idle cadence, so an unplugged photo disk greys out within seconds of the next
 * check rather than only after a reload; a folder an admin adds or removes refreshes it
 * (useLibraryFoldersQuery's mutations).
 */
export const useLibraryDiskUsageQuery = () =>
  useQuery({
    queryKey: folderKeys.diskUsage(),
    queryFn: () => endpoints.fetchLibraryDiskUsage(apiClient),
    refetchInterval: POLL_IDLE_MS,
    refetchOnWindowFocus: true,
  });
