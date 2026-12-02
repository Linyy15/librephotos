import type { PigPhoto } from "@librephotos/api-client";
import { Box, Button, Group, SegmentedControl, Stack, Switch, Text } from "@mantine/core";
import { IconArrowsShuffle } from "@tabler/icons-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useRoamPhotosQuery } from "../../api_client/photos/hooks/useRoamPhotosQuery";
import { MediaThumbnail } from "../common/MediaThumbnail";
import { PageHeader } from "../PageHeader";
import { SettingsPageFrame } from "../SettingsPageFrame";
import classes from "./RoamLayouts.module.css";

/** How many ids the page remembers, so "next batch" keeps moving. */
const REMEMBER = 50;

const STYLES = ["equal", "magazine", "stack", "mosaic", "filmstrip"] as const;
type Style = (typeof STYLES)[number];

/**
 * Five layouts of the same batch, for choosing one (2026-12-02).
 *
 * A test page: it draws the batch the roam page fetches, in each arrangement,
 * and nothing here decides which one ships. The picker at the top switches
 * between them without fetching again.
 */
export function RoamLabPage() {
  const { t } = useTranslation();
  const [shown, setShown] = useState<string[]>([]);
  const [videosOnly, setVideosOnly] = useState(false);
  const [style, setStyle] = useState<Style>("equal");
  const [active, setActive] = useState(0);
  const photos = useRoamPhotosQuery(shown, videosOnly);
  const batch = photos.data ?? [];
  const main = batch[active] ?? batch[0];

  const next = () => setShown(previous => [...batch.map(photo => photo.id), ...previous].slice(0, REMEMBER));

  const tile = (photo: PigPhoto, extra?: string) => (
    <Box key={photo.id} className={extra === undefined ? classes.tile : `${classes.tile} ${extra}`}>
      <MediaThumbnail imageHash={photo.image_hash} size={220} radius={0} className={classes.frame} />
    </Box>
  );

  return (
    <SettingsPageFrame header={<PageHeader title={t("roam.title")} />}>
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {t("roam.description")}
        </Text>

        <Group justify="space-between" wrap="wrap">
          <Group gap="sm">
            <Text size="sm" fw={500}>
              版式
            </Text>
            <SegmentedControl
              size="xs"
              value={style}
              onChange={value => setStyle(value as Style)}
              data={[
                { value: "equal", label: "等大方块" },
                { value: "magazine", label: "一大四小" },
                { value: "stack", label: "整行大图" },
                { value: "mosaic", label: "拼贴" },
                { value: "filmstrip", label: "大图+胶片条" },
              ]}
            />
          </Group>
          <Group gap="sm">
            <Switch
              label={t("roam.videosonly")}
              checked={videosOnly}
              onChange={event => {
                setVideosOnly(event.currentTarget.checked);
                setShown([]);
                setActive(0);
              }}
            />
            <Button leftSection={<IconArrowsShuffle size={16} />} onClick={next}>
              {t("roam.next")}
            </Button>
          </Group>
        </Group>

        {batch.length === 0 ? (
          <Text size="sm">{t("roam.empty")}</Text>
        ) : (
          <Stack gap="xs">
            {style === "equal" && <Box className={classes.grid}>{batch.map(photo => tile(photo))}</Box>}

            {style === "magazine" && <Box className={classes.magazine}>{batch.map(photo => tile(photo))}</Box>}

            {style === "stack" && <Box className={classes.stack}>{batch.map(photo => tile(photo))}</Box>}

            {style === "mosaic" && <Box className={classes.mosaic}>{batch.map(photo => tile(photo))}</Box>}

            {style === "filmstrip" && main !== undefined && (
              <Box className={classes.filmstrip}>
                <Box className={classes.filmstripMain}>
                  <MediaThumbnail imageHash={main.image_hash} size={520} radius={0} className={classes.frame} />
                </Box>
                <Box className={classes.filmstripStrip}>
                  {batch.map((photo, index) => (
                    <Box
                      key={photo.id}
                      className={index === active ? classes.filmstripActive : undefined}
                      onClick={() => setActive(index)}
                    >
                      <MediaThumbnail imageHash={photo.image_hash} size={140} radius={0} className={classes.frame} />
                    </Box>
                  ))}
                </Box>
              </Box>
            )}

            <Text size="xs" c="dimmed">
              当前版式：{[...STYLES].indexOf(style) + 1}/{STYLES.length} · 这一批 {batch.length} 张
            </Text>
          </Stack>
        )}
      </Stack>
    </SettingsPageFrame>
  );
}
