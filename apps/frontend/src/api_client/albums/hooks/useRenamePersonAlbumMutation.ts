import { albumKeys, endpoints, faceKeys, statsKeys } from "@librephotos/api-client";
import { useMutation } from "@tanstack/react-query";
import { notification } from "../../../service/notifications";
import { apiClient, queryClient } from "../../api";

type RenamePersonAlbumParams = {
  id: string;
  personName: string;
  newPersonName: string;
};

export const useRenamePersonAlbumMutation = () =>
  useMutation({
    mutationFn: async ({ id, personName, newPersonName }: RenamePersonAlbumParams) => {
      await endpoints.renamePerson(apiClient, id, newPersonName);
      notification.renamePerson(personName, newPersonName);
    },
    onSuccess: () => {
      // Invalidate relevant queries
      void queryClient.invalidateQueries({ queryKey: albumKeys.peopleAlbums() });
      void queryClient.invalidateQueries({ queryKey: faceKeys.personFaces() });
      void queryClient.invalidateQueries({ queryKey: faceKeys.incomplete() });
      void queryClient.invalidateQueries({ queryKey: statsKeys.counts() });
    },
  });
