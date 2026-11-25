import { endpoints, POLL_IDLE_MS, userKeys } from "@librephotos/api-client";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../api";

/**
 * The folders of the signed-in user's library, checked every 15 s so a disk that was unplugged
 * shows up without a reload (#123). `available: false` on a folder is what the offline banner
 * reads; the same answer already tells the scan to skip that folder and keep its photos.
 */
export const useOwnLibraryFoldersPolling = () =>
  useQuery({
    queryKey: userKeys.libraryFolders("self"),
    queryFn: () => endpoints.fetchOwnLibraryFolders(apiClient),
    refetchInterval: POLL_IDLE_MS,
    refetchOnWindowFocus: true,
  });
