import { Select } from "@mantine/core";
import React from "react";
import { useTranslation } from "react-i18next";

/** The "every year" option's value: a year is a number, so the Select needs a stand-in. */
const ALL_YEARS = "all";

type Props = Readonly<{
  /** The years the library has positioned photos in, oldest first. */
  years: readonly number[];
  year: number | undefined;
  onChange: (year: number | undefined) => void;
}>;

/**
 * The Places page's year: the map, the "places in view" grid and a point's photos show that year
 * only (1.6.0.57). Immich offers the same as a map filter; the options are the years the photos
 * on this map were taken in, so no year that shows nothing is offered.
 */
export function PlacesYearSelect({ years, year, onChange }: Props) {
  const { t } = useTranslation();
  if (years.length === 0) return null;
  const data = [
    { value: ALL_YEARS, label: t("placealbum.allyears") },
    ...years.map(value => ({ value: String(value), label: String(value) })),
  ];
  return (
    <Select
      aria-label={t("placealbum.year")}
      data={data}
      value={year === undefined ? ALL_YEARS : String(year)}
      onChange={next => onChange(next === null || next === ALL_YEARS ? undefined : Number(next))}
      allowDeselect={false}
      comboboxProps={{ withinPortal: false }}
      w={110}
      size="xs"
    />
  );
}
