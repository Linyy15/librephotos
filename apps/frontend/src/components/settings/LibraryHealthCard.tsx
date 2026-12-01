/**
 * 库体检卡（1.6.0.67）。
 *
 * 无日期、无位置、待处理重复、回收站——本来分散在四个页面里。这张卡把数字摆出来，每行一个直达链接；
 * 「无日期」那行直接给按钮（读元数据），因为那是唯一能让这个数字下降的动作。
 */
import { Button, Stack, Table, Text } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { useLibraryHealthQuery, useRecheckMetadataMutation } from "../../api_client/admin/hooks";
import { useFormatLocale } from "../../hooks/useFormatLocale";
import { useJobQueue } from "../../hooks/useJobQueue";
import { formatFileSize } from "../../util/fileSize";
import { DisabledReason } from "../common/DisabledReason";
import { TRASH_LINK } from "../menubars/navigation";
import { SettingsCard } from "./SettingsCard";

/** A row's action: a link to the page that fixes it, or the metadata button. */
function RowAction({
  kind,
  count,
}: Readonly<{ kind: "undated" | "unlocated" | "duplicates" | "trash" | "people"; count: number }>) {
  const { t } = useTranslation();
  const recheck = useRecheckMetadataMutation();
  const queue = useJobQueue();
  switch (kind) {
    case "undated":
      return (
        <DisabledReason reason={queue.busy ? t("jobs.queuebusy.reason") : false}>
          <Button size="compact-xs" variant="light" loading={recheck.isPending} onClick={() => recheck.mutate()}>
            {t("libraryhealth.readmetadata")}
          </Button>
        </DisabledReason>
      );
    case "unlocated":
      return (
        <Button component={Link} to="/album/places" size="compact-xs" variant="subtle">
          {t("libraryhealth.open", { count })}
        </Button>
      );
    case "duplicates":
      return (
        <Button component={Link} to="/organizing/duplicates" size="compact-xs" variant="subtle">
          {t("libraryhealth.open", { count })}
        </Button>
      );
    case "people":
      return (
        <Button component={Link} to="/album/name-people" size="compact-xs" variant="subtle">
          {t("libraryhealth.open", { count })}
        </Button>
      );
    case "trash":
      return (
        <Button component={Link} to={TRASH_LINK} size="compact-xs" variant="subtle">
          {t("libraryhealth.open", { count })}
        </Button>
      );
  }
}

export function LibraryHealthCard() {
  const { t } = useTranslation();
  const locale = useFormatLocale();
  const { data } = useLibraryHealthQuery();
  if (!data) return null;
  const rows = [
    { key: "undated", label: t("libraryhealth.rowundated"), count: data.undated },
    { key: "unlocated", label: t("libraryhealth.rowunlocated"), count: data.unlocated },
    { key: "people", label: t("libraryhealth.rowpeople"), count: data.unnamed_people },
    {
      key: "duplicates",
      label: t("libraryhealth.rowduplicateswithsize", {
        size: formatFileSize(data.duplicate_bytes ?? 0, locale),
      }),
      count: data.duplicates,
    },
    {
      key: "trash",
      label: t("libraryhealth.rowtrashwithsize", {
        size: formatFileSize(data.trash_bytes ?? 0, locale),
      }),
      count: data.trash,
    },
  ] as const;
  if (rows.every(row => row.count === 0)) return null;

  return (
    <SettingsCard>
      <Stack gap="xs">
        <Text fw={600}>{t("libraryhealth.cardtitle")}</Text>
        <Text size="sm" c="dimmed">
          {t("libraryhealth.carddescription")}
        </Text>
        <Table withTableBorder fz="sm">
          <Table.Tbody>
            {rows.map(row => (
              <Table.Tr key={row.key}>
                <Table.Td>{row.label}</Table.Td>
                <Table.Td w={90} ta="right">
                  {row.count}
                </Table.Td>
                <Table.Td w={150} ta="right">
                  <RowAction kind={row.key} count={row.count} />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
        <Text size="xs" c="dimmed">
          {t("libraryhealth.undatedfootnote")}
        </Text>
      </Stack>
    </SettingsCard>
  );
}
