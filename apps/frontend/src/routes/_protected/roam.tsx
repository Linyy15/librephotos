/**
 * 漫游页（1.6.0.77）。
 *
 * 3234 项的库，没人会翻到底。这一页每次随机给 5 个（可以只看视频），看完点「再来一批」，
 * 新的一批不会重复最近看过的 50 个。
 */
import { Button, Group, SimpleGrid, Stack, Switch, Text } from "@mantine/core";
import { IconArrowsShuffle } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useRoamPhotosQuery } from "../../api_client/photos/hooks/useRoamPhotosQuery";
import { ErrorState } from "../../components/common/ErrorState";
import { MediaThumbnail } from "../../components/common/MediaThumbnail";
import { PageLoader } from "../../components/common/PageLoader";
import { PageHeader } from "../../components/PageHeader";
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
  const photos = useRoamPhotosQuery(shown, videosOnly);
  if (photos.isLoading) {
    return (
      <SettingsPageFrame header={<PageHeader title={t("roam.title")} />}>
        <PageLoader />
      </SettingsPageFrame>
    );
  }
  if (photos.isError) {
    return (
      <SettingsPageFrame header={<PageHeader title={t("roam.title")} />}>
        <ErrorState failure={{ onRetry: () => void photos.refetch(), retrying: photos.isFetching }} />
      </SettingsPageFrame>
    );
  }
  const batch = photos.data ?? [];
  return (
    <SettingsPageFrame header={<PageHeader title={t("roam.title")} />}>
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
          <SimpleGrid cols={{ base: 1, xs: 2, sm: 3, lg: 5 }} spacing="sm">
            {batch.map(photo => (
              <MediaThumbnail
                key={photo.id}
                imageHash={photo.image_hash}
                size={180}
                video={photo.type === "video"}
                radius="sm"
              />
            ))}
          </SimpleGrid>
        )}
      </Stack>
    </SettingsPageFrame>
  );
}
