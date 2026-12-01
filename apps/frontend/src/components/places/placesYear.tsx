import React, { createContext, useContext } from "react";

/**
 * The year the Places map is showing (1.6.0.57), as the page's `?year=`.
 *
 * The page sets it; the spot card reads it to ask for the photos of that year only, which is
 * three components below the map. A context keeps the year out of every layer's props.
 */
const PlacesYearContext = createContext<number | undefined>(undefined);

export function PlacesYearProvider({
  year,
  children,
}: Readonly<{ year: number | undefined; children: React.ReactNode }>) {
  return <PlacesYearContext.Provider value={year}>{children}</PlacesYearContext.Provider>;
}

/** The year the places page shows, or undefined for every year. */
export function usePlacesYear(): number | undefined {
  return useContext(PlacesYearContext);
}
