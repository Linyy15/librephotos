import { albumKeys, endpoints, photoGridKeys } from "@librephotos/api-client";
import { useMutation } from "@tanstack/react-query";
import { notification } from "../../../service/notifications";
import { apiClient, queryClient } from "../../api";

type DeleteAutoAlbumParams = {
  id: string;
  albumTitle: string;
};

export const useDeleteAutoAlbumMutation = () =>
  useMutation({
    mutationFn: async ({ id, albumTitle }: DeleteAutoAlbumParams) => {
      await endpoints.deleteAutoAlbum(apiClient, id);
      notification.deleteAlbum(albumTitle);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: albumKeys.autoAlbums() });
      void queryClient.invalidateQueries({ queryKey: photoGridKeys.kind("autoAlbum") });
    },
  });
