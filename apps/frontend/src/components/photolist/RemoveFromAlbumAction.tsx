import { Button } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconFileMinus } from "@tabler/icons-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { ICON_SIZE } from "../../uiConstants";
import { DisabledReason } from "../common/DisabledReason";
import { RemoveFromAlbumModal } from "./RemoveFromAlbumModal";

type Props = Readonly<{
  title: string;
  count: number;
  reason?: string;
  loading: boolean;
  onRemove: (onSuccess: () => void) => void;
}>;

export function RemoveFromAlbumAction({ title, count, reason, loading, onRemove }: Props) {
  const { t } = useTranslation();
  const [opened, { open, close }] = useDisclosure(false);

  return (
    <>
      <DisabledReason reason={reason} position="bottom">
        <Button variant="light" size="xs" leftSection={<IconFileMinus size={ICON_SIZE.menu} />} onClick={open}>
          {t("selectionactions.removefromalbum")}
        </Button>
      </DisabledReason>
      <RemoveFromAlbumModal
        opened={opened && !reason}
        onClose={close}
        onConfirm={() => onRemove(close)}
        title={title}
        count={count}
        loading={loading}
      />
    </>
  );
}
