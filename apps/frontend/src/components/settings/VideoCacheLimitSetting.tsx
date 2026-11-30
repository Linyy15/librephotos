/**
 * How large the video cache may grow, and how much free space it leaves (1.6.0.61).
 *
 * The two limits were environment variables only; they are the settings that decide how much disk
 * a 3,000-video library may fill, so they belong on the page an admin already opens.
 */
import { Grid, NumberInput } from "@mantine/core";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useGetSettingsQuery } from "../../api_client/settings/hooks";
import { CONTROL_SPAN, SettingLabel } from "./ScanSettings";
import { useSaveSiteSettings } from "./useSaveSiteSettings";

const MAX_GB = 10000;

/** One number field that saves on blur and on Enter, like the other site settings. */
function LimitField({
  label,
  description,
  suffix,
  stored,
  onSave,
}: Readonly<{
  label: string;
  description: string;
  suffix: string;
  stored: number;
  onSave: (value: number) => void;
}>) {
  const [value, setValue] = useState<number | string>(stored);
  useEffect(() => {
    setValue(stored);
  }, [stored]);

  const commit = () => {
    // An emptied field puts back the stored value instead of saving nothing as 0.
    if (typeof value !== "number") {
      setValue(stored);
      return;
    }
    if (value !== stored) onSave(value);
  };

  return (
    <>
      <SettingLabel header={label} description={description} />
      <Grid.Col span={CONTROL_SPAN}>
        <NumberInput
          aria-label={label}
          value={value}
          min={0}
          max={MAX_GB}
          decimalScale={1}
          clampBehavior="strict"
          allowNegative={false}
          suffix={` ${suffix}`}
          onKeyDown={event => {
            if (event.key === "Enter") commit();
          }}
          onBlur={commit}
          onChange={setValue}
        />
      </Grid.Col>
    </>
  );
}

export function VideoCacheLimitSetting() {
  const { t } = useTranslation();
  const { data: settings, dataUpdatedAt } = useGetSettingsQuery();
  const save = useSaveSiteSettings();
  const maxGb = settings?.transcode_cache_max_gb ?? 10;
  const minFreeGb = settings?.transcode_cache_min_free_gb ?? 2;

  return (
    <>
      <LimitField
        key={`max-${dataUpdatedAt}-${maxGb}`}
        label={t("sitesettings.headercachemax")}
        description={t("sitesettings.cachemax")}
        suffix={t("sitesettings.cacheunit")}
        stored={maxGb}
        onSave={value => save({ transcode_cache_max_gb: value })}
      />
      <LimitField
        key={`free-${dataUpdatedAt}-${minFreeGb}`}
        label={t("sitesettings.headercachefree")}
        description={t("sitesettings.cachefree")}
        suffix={t("sitesettings.cacheunit")}
        stored={minFreeGb}
        onSave={value => save({ transcode_cache_min_free_gb: value })}
      />
    </>
  );
}
