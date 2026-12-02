import type { PigPhoto } from "@librephotos/api-client";
import { Media } from "@librephotos/api-client";
import { Box, Button, Group, SegmentedControl, Stack, Switch, Text, UnstyledButton } from "@mantine/core";
import { IconArrowsShuffle, IconPlayerPlay } from "@tabler/icons-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useRoamPhotosQuery } from "../../api_client/photos/hooks/useRoamPhotosQuery";
import { MediaThumbnail } from "../common/MediaThumbnail";
import { SpotLightbox } from "../map/SpotLightbox";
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
 * A test page: it draws the batch the roam page fetches, in each arrangement, and nothing here
 * decides which one ships. Any tile opens the lightbox, which is where a video actually plays.
 */
export function RoamLabPage() {
  const { t } = useTranslation();
  const [shown, setShown] = useState<string[]>([]);
  const [videosOnly, setVideosOnly] = useState(false);
  const [style, setStyle] = useState<Style>("equal");
  const [active, setActive] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const photos = useRoamPhotosQuery(shown, videosOnly);
  const batch = photos.data ?? [];
  const main = batch[active] ?? batch[0];

  const next = () => setShown(previous => [...batch.map(photo => photo.id), ...previous].slice(0, REMEMBER));

  const tile = (photo: PigPhoto) => (
    <UnstyledButton
      key={photo.id}
      className={classes.tile}
      onClick={() => setOpenId(photo.id)}
      aria-label={photo.type === Media.VIDEO ? t("roam.playvideo") : t("roam.viewphoto")}
    >
      <MediaThumbnail imageHash={photo.image_hash} size={220} fill radius={0} className={classes.frame} />
      {photo.type === Media.VIDEO && (
        <Box component="span" className={classes.playBadge}>
          <IconPlayerPlay size={18} />
        </Box>
      )}
    </UnstyledButton>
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
                <UnstyledButton
                  className={classes.filmstripMain}
                  onClick={() => setOpenId(main.id)}
                  aria-label={main.type === Media.VIDEO ? t("roam.playvideo") : t("roam.viewphoto")}
                >
                  <MediaThumbnail imageHash={main.image_hash} size={520} fill radius={0} className={classes.frame} />
                  {main.type === Media.VIDEO && (
                    <Box component="span" className={classes.playBadge}>
                      <IconPlayerPlay size={28} />
                    </Box>
                  )}
                </UnstyledButton>
                <Box className={classes.filmstripStrip}>
                  {batch.map((photo, index) => (
                    <UnstyledButton
                      key={photo.id}
                      className={index === active ? classes.filmstripActive : classes.filmstripItem}
                      onClick={() => setActive(index)}
                      aria-label={t("roam.pickphoto")}
                    >
                      <MediaThumbnail
                        imageHash={photo.image_hash}
                        size={140}
                        fill
                        radius={0}
                        className={classes.frame}
                      />
                      {photo.type === Media.VIDEO && (
                        <Box component="span" className={classes.stripPlay}>
                          <IconPlayerPlay size={12} />
                        </Box>
                      )}
                    </UnstyledButton>
                  ))}
                </Box>
              </Box>
            )}

            <Text size="xs" c="dimmed">
              {style === "filmstrip" ? "点大图播放/查看；点下面的小图切换大图" : "点任意一张放大观看，视频在放大后播放"}
              {" · "}
              当前版式 {[...STYLES].indexOf(style) + 1}/{STYLES.length} · 这一批 {batch.length} 张
            </Text>
          </Stack>
        )}
      </Stack>

      {openId !== null && <SpotLightbox photos={batch} startId={openId} onClose={() => setOpenId(null)} />}
    </SettingsPageFrame>
  );
}
