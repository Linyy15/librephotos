/**
 * 漫游页（1.6.0.77）。
 *
 * 3234 项的库，没人会翻到底。这一页每次随机给 5 个（可以只看视频），看完点「再来一批」，
 * 新的一批不会重复最近看过的 50 个。
 *
 * 1.7.0.11 起用「大图 + 胶片条」：一次看一张大的，下面一排缩略图切换，点大图进灯箱（视频在那里播）。
 */
import { Button, Group, Stack, Switch, Text } from "@mantine/core";
import { IconArrowsShuffle } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useRoamPhotosQuery } from "../../api_client/photos/hooks/useRoamPhotosQuery";
import { ErrorState } from "../../components/common/ErrorState";
import { PageLoader } from "../../components/common/PageLoader";
import { SpotLightbox } from "../../components/map/SpotLightbox";
import { PageHeader } from "../../components/PageHeader";
import { RoamFilmstrip } from "../../components/roam/RoamFilmstrip";
import { SettingsPageFrame } from "../../components/SettingsPageFrame";

/** How many ids the page remembers, so "next batch" keeps moving. */
const REMEMBER = 50;

export const Route = createFileRoute("/_protected/roam")({
  component: RoamPage,
});

function RoamPage() {
  const { t } = useTranslation();
  const [shown, setShown] = useState<string[]>([]);
  const [videosOnly, setVideosOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const photos = useRoamPhotosQuery(shown, videosOnly);

  const header = <PageHeader title={t("roam.title")} />;

  if (photos.isLoading) {
    return (
      <SettingsPageFrame header={header}>
        <PageLoader />
      </SettingsPageFrame>
    );
  }
  if (photos.isError) {
    return (
      <SettingsPageFrame header={header}>
        <ErrorState failure={{ onRetry: () => void photos.refetch(), retrying: photos.isFetching }} />
      </SettingsPageFrame>
    );
  }

  const batch = photos.data ?? [];

  return (
    <SettingsPageFrame header={header}>
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {t("roam.description")}
        </Text>
        <Group justify="space-between">
          <Switch
            label={t("roam.videosonly")}
            checked={videosOnly}
            onChange={event => {
              setVideosOnly(event.currentTarget.checked);
              setShown([]);
            }}
          />
          <Button
            leftSection={<IconArrowsShuffle size={16} />}
            onClick={() => setShown(previous => [...batch.map(photo => photo.id), ...previous].slice(0, REMEMBER))}
          >
            {t("roam.next")}
          </Button>
        </Group>
        {batch.length === 0 ? (
          <Text size="sm">{t("roam.empty")}</Text>
        ) : (
          <Stack gap="xs">
            <RoamFilmstrip photos={batch} onOpen={photo => setOpenId(photo.id)} />
            <Text size="xs" c="dimmed">
              {t("roam.hint")}
            </Text>
          </Stack>
        )}
      </Stack>

      {openId !== null && <SpotLightbox photos={batch} startId={openId} onClose={() => setOpenId(null)} />}
    </SettingsPageFrame>
  );
}
