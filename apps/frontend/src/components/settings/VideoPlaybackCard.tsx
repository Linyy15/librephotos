/**
 * The disk copies of converted videos (1.6.0.39) and the always-transcode switch
 * that used to sit under "experimental options" (1.6.0.40).
 *
 * A video the browser cannot decode is converted while it plays, and the result
 * is kept once as a seekable mp4. That copy is what makes the second play
 * scrubbable, so how much room it takes, and getting that room back, is a
 * setting the page owns rather than something only the log knows.
 */
import { Badge, Button, Group, Progress, Stack, Switch, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "react-i18next";
import { useTranscodeCacheClearMutation, useTranscodeCacheQuery } from "../../api_client/video/hooks";
import { useFormatLocale } from "../../hooks/useFormatLocale";
import { notification } from "../../service/notifications";
import { formatFileSize } from "../../util/fileSize";
import { DisabledReason } from "../common/DisabledReason";
import { ConfirmModal } from "../modals/ConfirmModal";
import type { UserSettingsCardProps } from "./userSettingsCard";

// Only the one switch lives on this card: taking the whole user would force every
// test to build one.
type Props = Readonly<{
  user: Pick<UserSettingsCardProps["user"], "transcode_videos">;
  onChange: UserSettingsCardProps["onChange"];
}>;

export function VideoPlaybackCard({ user, onChange }: Props) {
  const { t } = useTranslation();
  const locale = useFormatLocale();
  const { data, isPending } = useTranscodeCacheQuery();
  const [clearOpen, { open: openClear, close: closeClear }] = useDisclosure(false);
  const { mutate: clearCache, isPending: isClearing } = useTranscodeCacheClearMutation();

  const confirmClear = () => {
    clearCache(undefined, {
      onSuccess: result => {
        notification.success(t("settings.videoCacheCleared", { count: result.removed }));
        closeClear();
      },
    });
  };

  return (
    <Stack gap="sm">
      {/* Where the switch lived before (1.6.0.40): the card about video playback is
          where someone looks for it, not "experimental". */}
      <Switch
        label={t("settings.transcodevideo")}
        description={t("settings.transcodevideodescription")}
        checked={user.transcode_videos}
        onChange={event => onChange({ transcode_videos: event.currentTarget.checked })}
      />

      {isPending || !data ? null : (
        <>
          <Text size="sm" c="dimmed">
            {t("settings.videoCacheDescription")}
          </Text>

          {data.enabled ? (
            <>
              <Group justify="space-between">
                <Text size="sm">
                  {t("settings.videoCacheUsed", {
                    used: formatFileSize(data.bytes, locale),
                    limit: formatFileSize(data.max_bytes, locale),
                  })}
                </Text>
                <Badge variant="light" color="gray">
                  {t("settings.videoCacheCount", { count: data.count })}
                </Badge>
              </Group>
              <Progress value={data.max_bytes > 0 ? Math.min(100, (data.bytes / data.max_bytes) * 100) : 0} size="sm" />
              <Text size="xs" c="dimmed">
                {t("settings.videoCacheFree", { free: formatFileSize(data.free_bytes, locale) })}
              </Text>
              {data.in_flight > 0 && (
                <Text size="xs" c="dimmed">
                  {t("settings.videoCacheInFlight", { count: data.in_flight })}
                </Text>
              )}
              <Group>
                <DisabledReason reason={data.count === 0 ? t("settings.videoCacheEmpty") : undefined}>
                  <Button variant="default" size="sm" onClick={openClear}>
                    {t("settings.videoCacheClear")}
                  </Button>
                </DisabledReason>
              </Group>
            </>
          ) : (
            <Text size="sm" c="dimmed">
              {t("settings.videoCacheDisabled")}
            </Text>
          )}
        </>
      )}

      <ConfirmModal
        opened={clearOpen}
        onClose={closeClear}
        onConfirm={confirmClear}
        title={t("settings.videoCacheClearTitle")}
        message={t("settings.videoCacheClearMessage")}
        confirmLabel={t("settings.videoCacheClear")}
        loading={isClearing}
      />
    </Stack>
  );
}
