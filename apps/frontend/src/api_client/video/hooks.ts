import { endpoints, transcodeCacheKeys } from "@librephotos/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../api";

/** What the converted videos' disk cache holds (1.6.0.39), refreshed on demand. */
export const useTranscodeCacheQuery = () =>
  useQuery({
    queryKey: transcodeCacheKeys.stats(),
    queryFn: () => endpoints.fetchTranscodeCache(apiClient),
    staleTime: 30_000,
  });

/** Empty the cache: the videos stay, each is converted again when next played. */
export const useTranscodeCacheClearMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => endpoints.clearTranscodeCache(apiClient),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: transcodeCacheKeys.all });
    },
  });
};
