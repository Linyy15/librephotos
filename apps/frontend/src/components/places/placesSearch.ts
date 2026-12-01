/**
 * The Places page's `?edit=<id>`: open the editor on that place (the place page's Edit place, #1365).
 * `?year=2019` shows only the photos of that year on the map and in the grid (1.6.0.57).
 */
export type PlacesSearch = { edit?: number; year?: number };

export function validatePlacesSearch(search: Record<string, unknown>): PlacesSearch {
  const validated: PlacesSearch = {};
  const edit = Number(search.edit);
  if (Number.isInteger(edit) && edit > 0) validated.edit = edit;
  const year = Number(search.year);
  if (Number.isInteger(year) && year >= 1900 && year <= 2100) validated.year = year;
  return validated;
}
