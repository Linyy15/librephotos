/**
 * 元数据覆盖率卡（1.6.0.65）。
 *
 * 「读取元数据」到底读到了多少，之前只能靠数。这张卡把三件事的比例摆出来：拍摄时间、位置、缩略图，
 * 数字与「库体检」同源（GET /api/library-health/），重读一次就能看到变化。
 */
import { Group, Progress, Stack, Table, Text } from "@mantine/core";
import React from "react";
import { useTranslation } from "react-i18next";
import { useLibraryHealthQuery } from "../../api_client/admin/hooks";
import { SettingsCard } from "./SettingsCard";

/** ``have`` of ``total``, as a whole percentage; 0 when the library is empty. */
export function coveragePercent(have: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((have / total) * 100);
}

type Row = Readonly<{ label: string; have: number; total: number }>;

export function MetadataCoverageCard() {
  const { t } = useTranslation();
  const { data } = useLibraryHealthQuery();
  if (!data || data.photos === 0) return null;
  const rows: Row[] = [
    { label: t("coverage.dates"), have: data.photos - data.undated, total: data.photos },
    { label: t("coverage.positions"), have: data.photos - data.unlocated, total: data.photos },
    {
      label: t("coverage.thumbnails"),
      have: data.photos - data.without_thumbnail,
      total: data.photos,
    },
  ];
  return (
    <SettingsCard>
      <Stack gap="xs">
        <Text fw={600}>{t("coverage.title")}</Text>
        <Text size="sm" c="dimmed">
          {t("coverage.description")}
        </Text>
        <Table withTableBorder fz="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t("coverage.what")}</Table.Th>
              <Table.Th>{t("coverage.have")}</Table.Th>
              <Table.Th w={140}>{t("coverage.percent")}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map(row => (
              <Table.Tr key={row.label}>
                <Table.Td>{row.label}</Table.Td>
                <Table.Td>
                  {row.have} / {row.total}
                </Table.Td>
                <Table.Td>
                  <Group gap="xs" wrap="nowrap">
                    <Progress value={coveragePercent(row.have, row.total)} size="sm" w={80} />
                    <Text size="xs">{coveragePercent(row.have, row.total)}%</Text>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Stack>
    </SettingsCard>
  );
}
