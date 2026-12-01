import { Button, Group, Text } from "@mantine/core";
import React from "react";
import { useTranslation } from "react-i18next";
import { Panel } from "../common/surfaces/Panel";

type Props = Readonly<{
  /** How many groups are selected. */
  count: number;
  /** Keep the server's pick in each selected group and trash the rest. */
  onAutoResolve: () => void;
  /** Mark every selected group as not duplicates. */
  onDismiss: () => void;
  onDelete: () => void;
  onClear: () => void;
}>;

/**
 * The bar over the duplicates list while groups are selected (1.6.0.36/37): one
 * line saying how many, and the three things a selection is for. It sits above the
 * filters, as Google Photos' selection bar sits above its grid.
 */
export function DuplicatesSelectionBar({ count, onAutoResolve, onDismiss, onDelete, onClear }: Props) {
  const { t } = useTranslation();
  return (
    <Panel p="md" bg="var(--mantine-primary-color-light)">
      <Group justify="space-between">
        <Text size="sm" fw={500}>
          {t("duplicates.selectedCount", { count })}
        </Text>
        <Group>
          <Button variant="light" size="sm" onClick={onAutoResolve}>
            {t("duplicates.autoResolve")}
          </Button>
          <Button variant="light" size="sm" onClick={onDismiss}>
            {t("duplicates.notduplicates")}
          </Button>
          <Button variant="light" color="red" size="sm" onClick={onDelete}>
            {t("duplicates.deleteSelected")}
          </Button>
          <Button variant="light" size="sm" onClick={onClear}>
            {t("duplicates.clearSelection")}
          </Button>
        </Group>
      </Group>
    </Panel>
  );
}
