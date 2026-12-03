import { albumKeys, endpoints, photoGridKeys, statsKeys } from "@librephotos/api-client";
import { useMutation } from "@tanstack/react-query";
import { apiClient, queryClient } from "../../api";
import { startJob } from "../../jobs/startJob";

export const useDeleteMissingPhotosMutation = () =>
  useMutation({
    mutationFn: async () => {
      await startJob(() => endpoints.deleteMissingPhotos(apiClient));
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: albumKeys.autoAlbums() });
      void queryClient.invalidateQueries({ queryKey: photoGridKeys.kind("dateAlbums") });
      void queryClient.invalidateQueries({ queryKey: photoGridKeys.kind("dateAlbum") });
      void queryClient.invalidateQueries({ queryKey: photoGridKeys.recentlyAdded() });
      void queryClient.invalidateQueries({ queryKey: statsKeys.counts() });
      void queryClient.invalidateQueries({ queryKey: statsKeys.photoMonthCounts() });
    },
  });
