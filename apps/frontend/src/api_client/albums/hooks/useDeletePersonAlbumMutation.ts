import { albumKeys, endpoints, faceKeys, statsKeys } from "@librephotos/api-client";
import { useMutation } from "@tanstack/react-query";
import { notification } from "../../../service/notifications";
import { apiClient, queryClient } from "../../api";

export const useDeletePersonAlbumMutation = () =>
  useMutation({
    mutationFn: async (id: string) => {
      await endpoints.deletePerson(apiClient, id);
      notification.deletePerson();
    },
    onSuccess: () => {
      // Invalidate relevant queries
      void queryClient.invalidateQueries({ queryKey: albumKeys.peopleAlbums() });
      void queryClient.invalidateQueries({ queryKey: faceKeys.personFaces() });
      void queryClient.invalidateQueries({ queryKey: faceKeys.incomplete() });
      void queryClient.invalidateQueries({ queryKey: faceKeys.reviewCounts() });
      void queryClient.invalidateQueries({ queryKey: statsKeys.counts() });
    },
  });
