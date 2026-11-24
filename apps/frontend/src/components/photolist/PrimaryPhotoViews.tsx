import { Button, Group } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";

const PRIMARY_PHOTO_VIEWS = [
  { to: "/", label: "sidemenu.timeline" },
  { to: "/photos", label: "mediafilter.photos" },
  { to: "/videos", label: "sidemenu.videos" },
] as const;

export function isPrimaryPhotoView(pathname: string): boolean {
  return PRIMARY_PHOTO_VIEWS.some(view => view.to === pathname);
}

export function PrimaryPhotoViews({ pathname }: Readonly<{ pathname: string }>) {
  const { t } = useTranslation();

  return (
    <Group component="nav" aria-label={t("mediafilter.title")} gap="xs" mt="xs" wrap="wrap">
      {PRIMARY_PHOTO_VIEWS.map(({ to, label }) => (
        <Button
          key={to}
          renderRoot={props => (
            <Link
              {...props}
              to={to}
              search={to === pathname ? true : undefined}
              activeOptions={{ exact: true, includeSearch: false }}
            />
          )}
          variant={to === pathname ? "light" : "default"}
          size="sm"
          radius="xl"
        >
          {t(label)}
        </Button>
      ))}
    </Group>
  );
}
