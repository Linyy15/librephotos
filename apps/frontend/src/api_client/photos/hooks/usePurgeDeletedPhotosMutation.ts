import { duplicateKeys, endpoints, photoGridKeys, serverKeys, statsKeys } from "@librephotos/api-client";
import { useMutation } from "@tanstack/react-query";
import { notification } from "../../../service/notifications";
import { apiClient, queryClient } from "../../api";
import { selectionArgs, type PhotoSelection } from "../photoSelection";

export const usePurgeDeletedPhotosMutation = () =>
  useMutation({
    mutationFn: async (request: PhotoSelection) => {
      const data = await endpoints.deletePhotos(apiClient, ...selectionArgs(request));

      // Show notification based on mode
      if (request.select_all) {
        notification.removePhotos(data.count ?? 0);
      } else {
        notification.removePhotos(data.deleted?.length ?? request.image_hashes.length);
      }

      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: photoGridKeys.kind("dateAlbums") });
      void queryClient.invalidateQueries({ queryKey: photoGridKeys.kind("dateAlbum") });
      void queryClient.invalidateQueries({ queryKey: photoGridKeys.recentlyAdded() });
      void queryClient.invalidateQueries({ queryKey: statsKeys.counts() });
      void queryClient.invalidateQueries({ queryKey: statsKeys.photoMonthCounts() });
      void queryClient.invalidateQueries({ queryKey: serverKeys.storageStats() });
      void queryClient.invalidateQueries({ queryKey: duplicateKeys.all });
    },
  });
