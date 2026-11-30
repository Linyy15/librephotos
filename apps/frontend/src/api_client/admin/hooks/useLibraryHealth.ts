import { endpoints, libraryHealthKeys } from "@librephotos/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../api";
import { useRescanLibraryMetadataMutation } from "../../jobs/hooks";

/** The numbers the Library page offers to fix (1.6.0.64). */
export const useLibraryHealthQuery = () =>
  useQuery({
    queryKey: libraryHealthKeys.counts(),
    queryFn: () => endpoints.fetchLibraryHealth(apiClient),
    staleTime: 60_000,
  });

/**
 * The metadata read the banner offers (1.6.0.64): the endpoint of 1.6.0.58, and the health
 * numbers are read again a moment later so the banner can say what it found.
 */
export const useRecheckMetadataMutation = () => {
  const queryClient = useQueryClient();
  const rescan = useRescanLibraryMetadataMutation();
  return useMutation({
    mutationFn: () => rescan.mutateAsync(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: libraryHealthKeys.all }),
  });
};
