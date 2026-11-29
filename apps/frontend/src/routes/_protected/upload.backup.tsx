/**
 * 增量备份的页面（1.6.0.55）：手机账户菜单进入，从相册选照片，只传新的。
 */
import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import { BackupPageContent } from "../../components/upload/BackupPageContent";

export const Route = createFileRoute("/_protected/upload/backup")({
  component: BackupPage,
});

function BackupPage() {
  return <BackupPageContent />;
}
