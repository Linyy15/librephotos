import { albumKeys, endpoints, photoGridKeys, type MapBounds } from "@librephotos/api-client";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient } from "../../api";

/**
 * Where my photos were taken, for the Places map (#343), and the years they were taken in
 * (1.6.0.57): with `year`, only the photos of that year.
 */
export const useFetchPhotoMapPointsQuery = (year?: number) =>
  useQuery({
    queryKey: albumKeys.mapPoints(year),
    queryFn: () => endpoints.fetchPhotoMapPoints(apiClient, year),
  });

const NO_BOUNDS: MapBounds = { south: 0, west: 0, north: 0, east: 0 };

/**
 * The ids of my place albums with a photo inside `bounds` (of `year`, when given); off until the
 * map has reported a view. The ids of the last view stay while the next one loads, so the grid
 * does not empty on every pan.
 */
export const usePlaceAlbumsInBoundsQuery = (bounds: MapBounds | null, year?: number) =>
  useQuery({
    queryKey: albumKeys.placesInBounds(bounds ?? NO_BOUNDS, year),
    queryFn: () => endpoints.fetchPlaceAlbumsInBounds(apiClient, bounds ?? NO_BOUNDS, year),
    enabled: bounds !== null,
    placeholderData: keepPreviousData,
  });

/** My photos of `year` taken inside `bounds`, newest first: what a point of the map opens. */
export const usePhotosInBoundsQuery = (bounds: MapBounds | null, year?: number) =>
  useQuery({
    queryKey: photoGridKeys.inBounds(bounds ?? NO_BOUNDS, year),
    queryFn: () => endpoints.fetchPhotosInBounds(apiClient, bounds ?? NO_BOUNDS, year),
    enabled: bounds !== null,
  });
