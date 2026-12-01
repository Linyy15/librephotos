/**
 * 时长筛选（1.6.0.73）。
 *
 * 3227 个视频，想找 5 分钟以上的只能一路翻。这里给三个档位，选中就按视频时长过滤；
 * 后端在 `video_length`（文本列）上先转成数字再比较，所以 9 秒不会被当成比 10 秒长。
 */
import { Chip, Group } from "@mantine/core";
import type { ParseKeys } from "i18next";
import React from "react";
import { useTranslation } from "react-i18next";

/** The offered lengths, in seconds; 0 is "any". */
export const DURATION_CHOICES: readonly number[] = [0, 60, 300, 600];

// One key per choice, so a label is never built from a value at runtime.
const LABEL_KEYS: Readonly<Record<number, ParseKeys>> = {
  0: "videolength.any",
  60: "videolength.one",
  300: "videolength.five",
  600: "videolength.ten",
};

export function DurationChips({ value, onChange }: Readonly<{ value: number; onChange: (seconds: number) => void }>) {
  const { t } = useTranslation();
  return (
    <Group gap="xs" px="xs" pb="xs">
      {DURATION_CHOICES.map(seconds => (
        <Chip key={seconds} checked={value === seconds} onChange={() => onChange(seconds)} size="sm" variant="light">
          {t(LABEL_KEYS[seconds] ?? "videolength.any")}
        </Chip>
      ))}
    </Group>
  );
}
