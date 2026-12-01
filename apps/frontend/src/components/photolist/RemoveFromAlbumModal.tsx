import React from "react";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../modals/ConfirmModal";

type Props = Readonly<{
  opened: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  count: number;
  loading: boolean;
}>;

export function RemoveFromAlbumModal({ opened, onClose, onConfirm, title, count, loading }: Props) {
  const { t } = useTranslation();
  return (
    <ConfirmModal
      opened={opened}
      onClose={onClose}
      onConfirm={onConfirm}
      title={t("selectionactions.removephotostitle", { count, title })}
      message={t("selectionactions.removefromalbumdescription")}
      confirmLabel={t("collab.removeMine")}
      confirmColor="brand"
      loading={loading}
    />
  );
}
