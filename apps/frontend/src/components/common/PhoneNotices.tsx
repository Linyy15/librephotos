/**
 * Two small honesty notes for the phone (1.6.0.53).
 *
 * Offline: the app is useless without the server, so say so instead of showing
 * a spinner. Not installed: a phone browser hides the way to the home screen,
 * and installing is what makes the share target and the full-screen app work.
 */
import { Notification, Stack } from "@mantine/core";
import { useMediaQuery, useNetwork } from "@mantine/hooks";
import { IconCloudOff, IconDeviceMobile } from "@tabler/icons-react";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { STORAGE_KEYS, useStoredState } from "../../util/storage";

const STORED = z.boolean();

/** Whether the page runs as the installed app rather than in a browser tab. */
function useStandalone(): boolean {
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(display-mode: standalone)");
    // iOS Safari has no display-mode; it sets navigator.standalone instead.
    const iosStandalone = "standalone" in navigator;
    setStandalone(query.matches || iosStandalone);
    const update = () => setStandalone(query.matches);
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return standalone;
}

export function PhoneNotices() {
  const { t } = useTranslation();
  const isPhone = useMediaQuery("(max-width: 36em)");
  const standalone = useStandalone();
  const { online } = useNetwork();
  const [dismissed, setDismissed] = useStoredState(STORAGE_KEYS.installHintDismissed, STORED, false);

  const showInstall = isPhone && !standalone && !dismissed;

  if (online && !showInstall) {
    return null;
  }
  return (
    <Stack gap={6} px="xs" pt="xs">
      {!online && (
        <Notification
          icon={<IconCloudOff size={18} />}
          color="orange"
          withCloseButton={false}
          title={t("notices.offline")}
        >
          {t("notices.offlinetext")}
        </Notification>
      )}
      {showInstall && (
        <Notification
          icon={<IconDeviceMobile size={18} />}
          color="blue"
          title={t("notices.install")}
          onClose={() => setDismissed(() => true)}
        >
          {t("notices.installtext")}
        </Notification>
      )}
    </Stack>
  );
}
