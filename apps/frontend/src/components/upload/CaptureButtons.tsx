/**
 * 手机直接拍、直接传（1.6.0.79）。
 *
 * 手机上「上传」最顺的路是不经过相册：打开相机拍一张/录一段，拍完立刻进上传队列。
 * `capture="environment"` 让手机用后置摄像头直接开相机；桌面浏览器会退化成普通文件选择器。
 */
import { Button, Group, Stack, Text } from "@mantine/core";
import { IconCamera, IconVideo } from "@tabler/icons-react";
import React, { useRef } from "react";
import { useTranslation } from "react-i18next";

/** The two camera pickers: a still and a clip, both straight into ``onFiles``. */
export function CaptureButtons({
  onFiles,
  disabled,
}: Readonly<{ onFiles: (files: File[]) => void; disabled?: boolean }>) {
  const { t } = useTranslation();
  const camera = useRef<HTMLInputElement | null>(null);
  const camcorder = useRef<HTMLInputElement | null>(null);

  const take = (input: HTMLInputElement | null) => {
    const files = Array.from(input?.files ?? []);
    if (files.length > 0) onFiles(files);
    if (input) input.value = "";
  };

  return (
    <Stack gap={4}>
      <Text size="xs" c="dimmed">
        {t("backup.capturehint")}
      </Text>
      <Group gap="xs">
        <Button
          variant="light"
          leftSection={<IconCamera size={16} />}
          disabled={disabled === true}
          onClick={() => camera.current?.click()}
        >
          {t("backup.capturephoto")}
        </Button>
        <Button
          variant="light"
          leftSection={<IconVideo size={16} />}
          disabled={disabled === true}
          onClick={() => camcorder.current?.click()}
        >
          {t("backup.capturevideo")}
        </Button>
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          data-testid="capture-photo-input"
          onChange={event => take(event.currentTarget)}
        />
        <input
          ref={camcorder}
          type="file"
          accept="video/*"
          capture="environment"
          hidden
          data-testid="capture-video-input"
          onChange={event => take(event.currentTarget)}
        />
      </Group>
    </Stack>
  );
}
