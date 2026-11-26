import React from "react";
import { useTranslation } from "react-i18next";
import { i18nResolvedLanguage } from "../../i18n";
import { compactFileSize, formatFileSize } from "../../util/fileSize";
import { TileBadge, TileCorner } from "./TileBadge";

type Item = Readonly<{ id: string; size?: number | null }>;

/**
 * A tile's file size (1.6.0.28). The sorted library grid is the cleanup view:
 * it is ordered by size, and deciding what to delete wants the number, not
 * only the order. Only that grid draws this; every other view keeps its
 * bottom-right corner for who a photo is from (which the sorted view never
 * needs, since it lists the user's own photos).
 *
 * The badge is the compact form ("17G", "2.8G") because a justified row can
 * give a tile 36px; the full localized size is its tooltip and its accessible
 * name. A size the scan has not measured draws nothing.
 */
export function SizeOverlay({ item }: Readonly<{ item: Item }>) {
  const { t } = useTranslation();
  if (!item.size) return null;
  const label = t("phototile.filesize", { size: formatFileSize(item.size, i18nResolvedLanguage()) });
  return (
    <TileCorner position="bottomRight">
      <TileBadge role="img" aria-label={label} title={label}>
        {compactFileSize(item.size)}
      </TileBadge>
    </TileCorner>
  );
}
