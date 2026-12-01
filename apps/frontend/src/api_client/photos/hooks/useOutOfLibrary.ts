import { endpoints } from "@librephotos/api-client";
import type { OutOfLibraryPhoto } from "@librephotos/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../../api";
import { invalidatePhotoLists } from "../invalidatePhotoLists";
import { selectionArgs, type PhotoSelection } from "../photoSelection";

const outOfLibraryKeys = {
  all: ["outOfLibrary"] as const,
};

/** The photos moved out of the library: the one list that can put them back. */
export const useOutOfLibraryQuery = () =>
  useQuery<OutOfLibraryPhoto[]>({
    queryKey: outOfLibraryKeys.all,
    queryFn: () => endpoints.fetchOutOfLibrary(apiClient),
  });

type SetOutOfLibraryRequest = PhotoSelection & { out: boolean };

/** Move photos out of the library, or back in; the file stays on disk either way. */
export const useSetOutOfLibraryMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: SetOutOfLibraryRequest) => {
      const [imageHashes, selectAll] = selectionArgs(request);
      return endpoints.setPhotosOutOfLibrary(apiClient, imageHashes, request.out, selectAll);
    },
    onSuccess: () => {
      invalidatePhotoLists(queryClient);
      void queryClient.invalidateQueries({ queryKey: outOfLibraryKeys.all });
    },
  });
};
