/**
 * 「只允许本机、家庭网络与隧道」开关（1.6.0.84）。
 *
 * 这个版本没有二次验证，所以把端口映射到公网等于把照片挂在密码后面。打开这个开关后，
 * 只有本机、家里的局域网和隧道（100.64.0.0/10）能访问，公网直连会被拒绝并说明原因。
 */
import { Stack, Switch, Text } from "@mantine/core";
import React from "react";
import { useTranslation } from "react-i18next";
import { useGetSettingsQuery } from "../../api_client/settings/hooks";
import { SettingsCard } from "./SettingsCard";
import { useSaveSiteSettings } from "./useSaveSiteSettings";

export function AccessLimitSetting() {
  const { t } = useTranslation();
  const { data: settings } = useGetSettingsQuery();
  const save = useSaveSiteSettings();
  if (!settings) return null;
  return (
    <SettingsCard>
      <Stack gap="xs">
        <Text fw={600}>{t("accesslimit.title")}</Text>
        <Text size="sm" c="dimmed">
          {t("accesslimit.description")}
        </Text>
        <Switch
          label={t("accesslimit.switch")}
          checked={settings.access_local_only === true}
          onChange={event => save({ access_local_only: event.currentTarget.checked })}
        />
        <Text size="xs" c="dimmed">
          {t("accesslimit.note")}
        </Text>
      </Stack>
    </SettingsCard>
  );
}
