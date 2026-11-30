import { endpoints, photoGridKeys } from "@librephotos/api-client";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient } from "../../api";

/** The roam's batch of photos (1.6.0.77); the page keeps the ids it has shown. */
export const useRoamPhotosQuery = (exclude: readonly string[], videosOnly: boolean) =>
  useQuery({
    queryKey: photoGridKeys.roam([...exclude], videosOnly),
    queryFn: () => endpoints.fetchRoamPhotos(apiClient, { exclude, videosOnly }),
    placeholderData: keepPreviousData,
  });
