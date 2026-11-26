import type { VaultItem } from "@librephotos/api-client";
import { ActionIcon, Box, Button, Group, Modal, Stack, Text, useMantineTheme } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  IconX as Close,
  IconChevronRight as Next,
  IconChevronLeft as Previous,
  IconTrash as Trash,
} from "@tabler/icons-react";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ICON_SIZE } from "../../uiConstants";
import classes from "./VaultViewer.module.css";

type Props = Readonly<{
  /** The list the viewer steps through: the album or "All" on screen. */
  items: VaultItem[];
  index: number;
  onClose: () => void;
  onIndex: (index: number) => void;
  /** Deletes the item on screen; the page asks for confirmation here first. */
  onDelete: (item: VaultItem) => void;
  deleting: boolean;
}>;

/**
 * The private space's viewer (1.6.0.27): the item at its own size, the album's
 * previous and next at the edges, and delete behind one confirmation. It plays
 * the file from its signed address, so a multi-gigabyte video streams and seeks
 * instead of being downloaded first.
 */
export function VaultViewer({ items, index, onClose, onIndex, onDelete, deleting }: Props) {
  const { t } = useTranslation();
  const theme = useMantineTheme();
  const fullScreen = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`);
  const [confirming, setConfirming] = useState(false);
  // A signed address can expire while the viewer is open, or a codec can be
  // unreadable: say so instead of leaving a black stage.
  const [failed, setFailed] = useState(false);
  const item = items[index];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" && index > 0) onIndex(index - 1);
      if (event.key === "ArrowRight" && index < items.length - 1) onIndex(index + 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, items.length, onIndex]);

  // A deleted item takes its index with it; the step resets the confirmation.
  useEffect(() => setConfirming(false), [index]);
  // Another item may load fine where this one failed.
  useEffect(() => setFailed(false), [index]);

  if (!item) return null;
  const hasPrevious = index > 0;
  const hasNext = index < items.length - 1;

  return (
    <Modal
      opened
      onClose={onClose}
      fullScreen={fullScreen}
      size="xl"
      padding={0}
      withCloseButton={false}
      centered
      aria-label={t("vault.viewer")}
    >
      <Box className={classes.bar}>
        <Text fw={600} lineClamp={1} title={item.name} className={classes.name}>
          {item.name}
        </Text>
        <Group gap={4} wrap="nowrap">
          <Text size="xs" c="dimmed">
            {t("vault.position", { index: index + 1, total: items.length })}
          </Text>
          <ActionIcon variant="subtle" aria-label={t("close")} onClick={onClose}>
            <Close size={ICON_SIZE.toolbar} />
          </ActionIcon>
        </Group>
      </Box>

      <Box bg="black" className={classes.stage}>
        {failed ? (
          <Text c="white" size="sm">
            {t("vault.fileUnavailable")}
          </Text>
        ) : item.media_type === "video" ? (
          <video
            key={item.id}
            src={item.file_url}
            className={classes.video}
            controls
            autoPlay
            playsInline
            preload="metadata"
            onError={() => setFailed(true)}
          />
        ) : (
          <img
            key={item.id}
            src={item.file_url}
            alt={item.name}
            className={classes.image}
            onError={() => setFailed(true)}
          />
        )}
        {hasPrevious ? (
          <ActionIcon
            className={classes.step}
            data-side="previous"
            variant="filled"
            color="dark"
            size="lg"
            aria-label={t("vault.previous")}
            onClick={() => onIndex(index - 1)}
          >
            <Previous size={ICON_SIZE.toolbar} />
          </ActionIcon>
        ) : null}
        {hasNext ? (
          <ActionIcon
            className={classes.step}
            data-side="next"
            variant="filled"
            color="dark"
            size="lg"
            aria-label={t("vault.next")}
            onClick={() => onIndex(index + 1)}
          >
            <Next size={ICON_SIZE.toolbar} />
          </ActionIcon>
        ) : null}
      </Box>

      <Box className={classes.footer}>
        {confirming ? (
          <Stack gap="xs">
            <Text size="sm">{t("vault.deleteItemBody")}</Text>
            <Group justify="flex-end" gap="xs">
              <Button variant="default" size="compact-sm" onClick={() => setConfirming(false)}>
                {t("cancel")}
              </Button>
              <Button color="red" size="compact-sm" loading={deleting} onClick={() => onDelete(item)}>
                {t("delete")}
              </Button>
            </Group>
          </Stack>
        ) : (
          <Group justify="space-between">
            <Text size="xs" c="dimmed">
              {t("vault.deleteItemHint")}
            </Text>
            <Button
              variant="subtle"
              color="red"
              size="compact-sm"
              leftSection={<Trash size={ICON_SIZE.menu} />}
              onClick={() => setConfirming(true)}
            >
              {t("delete")}
            </Button>
          </Group>
        )}
      </Box>
    </Modal>
  );
}
