import type { PigPhoto } from "@librephotos/api-client";
import { Media } from "@librephotos/api-client";
import { Box, UnstyledButton } from "@mantine/core";
import { IconPlayerPlay } from "@tabler/icons-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { MediaThumbnail } from "../common/MediaThumbnail";
import classes from "./RoamFilmstrip.module.css";

type Props = Readonly<{
  photos: readonly PigPhoto[];
  /** The large photo was picked: open it, which is where a video plays. */
  onOpen: (photo: PigPhoto) => void;
}>;

/**
 * The batch as one large photo over a strip of the whole batch (1.7.0.11).
 *
 * The strip switches the large photo, so a batch is seen one at a time instead of as five squares;
 * the large one opens in the lightbox, which is the only place a video actually plays.
 */
export function RoamFilmstrip({ photos, onOpen }: Props) {
  const { t } = useTranslation();
  const [pickedId, setPickedId] = useState<string | null>(null);
  // A new batch leaves pickedId pointing at nothing, and the first photo shows.
  const active = photos.find(photo => photo.id === pickedId) ?? photos[0];

  if (active === undefined) {
    return null;
  }

  return (
    <Box className={classes.frame}>
      <UnstyledButton
        className={classes.main}
        onClick={() => onOpen(active)}
        aria-label={active.type === Media.VIDEO ? t("roam.playvideo") : t("roam.viewphoto")}
      >
        <MediaThumbnail
          imageHash={active.image_hash}
          size={960}
          fill
          radius={0}
          video={active.type === Media.VIDEO}
          className={classes.image}
        />
        {active.type === Media.VIDEO && (
          <Box component="span" className={classes.play}>
            <IconPlayerPlay size={30} />
          </Box>
        )}
      </UnstyledButton>

      <Box className={classes.strip}>
        {photos.map(photo => (
          <UnstyledButton
            key={photo.id}
            className={photo.id === active.id ? classes.chipActive : classes.chip}
            onClick={() => setPickedId(photo.id)}
            aria-label={t("roam.pickphoto")}
            aria-current={photo.id === active.id}
          >
            <MediaThumbnail
              imageHash={photo.image_hash}
              size={160}
              fill
              radius={0}
              video={photo.type === Media.VIDEO}
              className={classes.image}
            />
            {photo.type === Media.VIDEO && (
              <Box component="span" className={classes.chipPlay}>
                <IconPlayerPlay size={12} />
              </Box>
            )}
          </UnstyledButton>
        ))}
      </Box>
    </Box>
  );
}
