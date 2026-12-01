/**
 * 「还没有任何照片带位置」的两条出路（1.6.0.66）。
 *
 * 地图按拍摄位置画点，而库里 3234 项没有一条带位置：不说明原因，这一页看起来就像坏了。
 */
import { Alert, Button, Group, Stack, Text } from "@mantine/core";
import { IconMap2 as Map2 } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";

export function PlacesEmptyMapHint({ show }: Readonly<{ show: boolean }>) {
  const { t } = useTranslation();
  if (!show) return null;
  return (
    <Alert color="brand" variant="light" icon={<Map2 size={18} />}>
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          {t("placealbum.emptytitle")}
        </Text>
        <Text size="sm">{t("placealbum.emptytext")}</Text>
        <Group gap="xs">
          <Button component={Link} to="/library" size="xs" variant="light">
            {t("placealbum.emptyread")}
          </Button>
        </Group>
      </Stack>
    </Alert>
  );
}
