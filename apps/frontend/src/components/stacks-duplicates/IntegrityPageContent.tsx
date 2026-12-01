import { Badge, Group, SimpleGrid, Stack, Table, Text, Tooltip } from "@mantine/core";
import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { useIntegrityReportQuery } from "../../api_client/integrity/hooks";
import { ListEmptyState } from "../common/ListEmptyState";
import { PageLoader } from "../common/PageLoader";
import { ContentCard } from "../common/surfaces/ContentCard";
import { useListFailure } from "../common/useListFailure";

/**
 * What is missing from the library (1.6.0.41): a photo with no file row, no big
 * thumbnail or no codec is a grey square or a broken card, and until now nothing
 * said how many there were. The counts come from rows; checking the files on disk
 * is a different job.
 */
export function IntegrityPageContent() {
  const { t } = useTranslation();
  const query = useIntegrityReportQuery();
  const { data, isPending } = query;
  const failure = useListFailure(query);

  if (isPending) {
    return <PageLoader />;
  }
  if (failure || !data) {
    return (
      <ListEmptyState failure={failure} title={t("integrity.error")} description={t("integrity.errordescription")} />
    );
  }

  const counts = [
    { key: "no_file", value: data.no_file, severity: "red" },
    { key: "no_thumbnail", value: data.no_thumbnail, severity: "orange" },
    { key: "unprobed_videos", value: data.unprobed_videos, severity: "orange" },
    { key: "no_metadata", value: data.no_metadata, severity: "gray" },
  ] as const;

  return (
    <Stack gap="lg">
      <ContentCard padding="md">
        <Group gap="xs" align="center">
          {data.broken === 0 ? (
            <IconCircleCheck size={20} color="var(--mantine-color-green-6)" />
          ) : (
            <IconAlertTriangle size={20} color="var(--mantine-color-orange-6)" />
          )}
          <Text fw={600}>
            {data.broken === 0
              ? t("integrity.allgood", { total: data.total })
              : t("integrity.summary", { count: data.broken, total: data.total })}
          </Text>
        </Group>
        <Text size="sm" c="dimmed" mt={6}>
          {t("integrity.description")}
        </Text>
      </ContentCard>

      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
        {counts.map(count => (
          <ContentCard key={count.key} padding="sm">
            <Text size="xs" c="dimmed">
              {t(`integrity.${count.key}`)}
            </Text>
            <Badge size="lg" variant="light" color={count.severity} mt={4}>
              {count.value}
            </Badge>
          </ContentCard>
        ))}
      </SimpleGrid>

      {data.entries.length > 0 && (
        <ContentCard padding={0}>
          <Table.ScrollContainer minWidth={320} type="native">
            <Table highlightOnHover verticalSpacing="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t("integrity.photo")}</Table.Th>
                  <Table.Th>{t("integrity.problem")}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {data.entries.map(entry => (
                  <Table.Tr key={entry.image_hash}>
                    <Table.Td>
                      <Tooltip label={entry.path ?? t("integrity.nofile")}>
                        <Text size="xs" ff="monospace" lineClamp={1} maw={220}>
                          {entry.image_hash}
                        </Text>
                      </Tooltip>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={4}>
                        {entry.reasons.map(reason => (
                          <Badge key={reason} size="xs" variant="light" color={entry.video ? "orange" : "gray"}>
                            {t(`integrity.reason.${reason}`)}
                          </Badge>
                        ))}
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          {data.broken > data.entries.length && (
            <Text size="xs" c="dimmed" p="sm">
              {t("integrity.listed", { listed: data.entries.length, total: data.broken })}
            </Text>
          )}
        </ContentCard>
      )}
    </Stack>
  );
}
