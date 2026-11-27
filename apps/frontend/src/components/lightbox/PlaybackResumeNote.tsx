import { Button, Text } from "@mantine/core";
import { IconPlayerPlayFilled as PlayIcon } from "@tabler/icons-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { formatVideoTime } from "../../util/dateUtils";
import classes from "./VideoStartNote.module.css";

type Props = Readonly<{
  seconds: number;
  onContinue: () => void;
}>;

/**
 * The offer to continue a video where it was last stopped (1.6.0.33): a short
 * note over the top of the video, like the face-start note, that a click moves
 * to that moment and anything else leaves the video alone. The choice was the
 * user's: never jump a film forward on its own.
 */
export function PlaybackResumeNote({ seconds, onContinue }: Props) {
  const { t } = useTranslation();
  return (
    <div className={classes.note} role="status">
      <PlayIcon size={16} aria-hidden="true" className={classes.icon} />
      <Text size="sm" c="white" className={classes.text}>
        {t("lightbox.videoplayback.resumed", { time: formatVideoTime(seconds) })}
      </Text>
      <Button size="compact-xs" variant="white" color="dark" className={classes.button} onClick={onContinue}>
        {t("lightbox.videoplayback.continue")}
      </Button>
    </div>
  );
}
