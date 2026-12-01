import { Button, Group, Modal, Stack, Table, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import React from "react";
import { useTranslation } from "react-i18next";
import { useOutOfLibraryQuery, useSetOutOfLibraryMutation } from "../../api_client/photos/hooks/useOutOfLibrary";
import { MediaThumbnail } from "../common/MediaThumbnail";
import { SettingsCard } from "./SettingsCard";

/**
 * The photos moved out of the library (2026-12-02): the file stays where it is and the scan skips
 * it, so this card is the only place that can take it back.
 */
export function OutOfLibraryCard() {
  const { t } = useTranslation();
  const [opened, { open, close }] = useDisclosure(false);
  const moved = useOutOfLibraryQuery();
  const putBack = useSetOutOfLibraryMutation();

  const rows = moved.data ?? [];

  return (
    <SettingsCard>
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Stack gap={4}>
          <Text fw={600}>{t("outOfLibrary.title")}</Text>
          <Text size="sm" c="dimmed">
            {t("outOfLibrary.description")}
          </Text>
          <Text size="sm">{t("outOfLibrary.count", { count: rows.length })}</Text>
        </Stack>
        <Button variant="default" onClick={open} disabled={rows.length === 0}>
          {t("outOfLibrary.review")}
        </Button>
      </Group>

      <Modal opened={opened} onClose={close} title={t("outOfLibrary.title")} size="lg">
        <Stack gap="xs">
          {rows.length === 0 ? (
            <Text size="sm" c="dimmed">
              {t("outOfLibrary.empty")}
            </Text>
          ) : (
            <Table>
              <Table.Tbody>
                {rows.map(row => (
                  <Table.Tr key={row.image_hash}>
                    <Table.Td w={56}>
                      <MediaThumbnail imageHash={row.image_hash} size={40} radius={4} />
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{t("outOfLibrary.row", { size: formatSize(row.size_bytes) })}</Text>
                    </Table.Td>
                    <Table.Td w={120} ta="right">
                      <Button
                        size="xs"
                        variant="light"
                        loading={putBack.isPending}
                        onClick={() => putBack.mutate({ image_hashes: [row.image_hash], out: false })}
                      >
                        {t("outOfLibrary.putBack")}
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
        </Stack>
      </Modal>
    </SettingsCard>
  );
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
