import type { VaultItem } from "@librephotos/api-client";
import { Text } from "@mantine/core";
import { IconPhoto as Photo, IconPlayerPlayFilled as Play } from "@tabler/icons-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { ContentCard } from "../common/surfaces/ContentCard";
import classes from "./VaultItemTile.module.css";

/**
 * One item in the private space's grid (1.6.0.27): the still the server made
 * when it was uploaded, not the file itself. A video shows a play mark over its
 * still; a file nothing could read a still from shows a placeholder. Opening it
 * is the page's job (the viewer, with the item's signed address).
 */
export function VaultItemTile({ item, onOpen }: Readonly<{ item: VaultItem; onOpen: () => void }>) {
  const { t } = useTranslation();
  const video = item.media_type === "video";
  const label = `${item.name}${video ? `, ${t("vault.video")}` : ""}`;

  return (
    <ContentCard padding="xs" className={classes.tile}>
      <button type="button" className={classes.button} onClick={onOpen} aria-label={label} title={item.name}>
        {item.thumb_url ? (
          // The signed address the list carries: no fetch, no grant header.
          <img src={item.thumb_url} alt="" className={classes.still} loading="lazy" />
        ) : (
          <span className={classes.placeholder} aria-hidden>
            {video ? <Play size={28} /> : <Photo size={28} />}
          </span>
        )}
        {video ? (
          <span className={classes.play} aria-hidden>
            <Play size={16} />
          </span>
        ) : null}
      </button>
      <Text size="xs" mt={4} lineClamp={1} title={item.name}>
        {item.name}
      </Text>
    </ContentCard>
  );
}
