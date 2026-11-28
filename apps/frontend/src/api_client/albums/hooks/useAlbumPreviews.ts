import { albumKeys, endpoints } from "@librephotos/api-client";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../../api";

/** The first page of the thing albums and how many there are: the hub shows a few (1.6.0.47). */
export const useFetchThingsAlbumsPreviewQuery = () =>
  useQuery({
    queryKey: albumKeys.thingsAlbumsPreview(),
    queryFn: () => endpoints.fetchThingAlbumsPage(apiClient),
  });

/** The first page of the event albums and how many there are (1.6.0.47). */
export const useFetchAutoAlbumsPreviewQuery = () =>
  useQuery({
    queryKey: albumKeys.autoAlbumsPreview(),
    queryFn: () => endpoints.fetchAutoAlbumsPage(apiClient),
  });
