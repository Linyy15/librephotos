import type { MantineColor } from "@mantine/core";
import type { Icon } from "@tabler/icons-react";
import {
  IconAlbum as Album,
  IconArrowsShuffle as ArrowsShuffle,
  IconLock as Lock,
  IconPhoto as Photo,
  IconTrash as Trash,
  IconUsers as Users,
} from "@tabler/icons-react";
import type { TFunction } from "i18next";

type SubmenuItem = {
  label: string;
  link: string;
  icon: Icon;
  header: string;
  separator: boolean;
  disabled: boolean;
  color: MantineColor;
};

type MenuItem = {
  label: string;
  link: string;
  icon: Icon;
  color?: MantineColor;
  display?: boolean;
  /**
   * A tab of the phone's bottom bar (default true). Trash and the private
   * space are rare destinations a phone reaches from the account sheet: the
   * bar keeps the three sections people switch between, and what is left of
   * its width is the account button (1.6.0.26).
   */
  phone?: boolean;
  submenu?: Array<Partial<SubmenuItem>>;
  /** Paths whose sub-pages also highlight this entry; defaults to [link]. */
  activePrefixes?: string[];
};

export const TRASH_LINK = "/deleted";

/** Whether a nav entry is the current section, e.g. Albums on /album/user/3. */
export function isNavItemActive(item: Pick<MenuItem, "link" | "activePrefixes">, pathname: string): boolean {
  return (item.activePrefixes ?? [item.link]).some(prefix =>
    // "/" prefixes every path, so the timeline entry only matches itself.
    prefix === "/" ? pathname === "/" : pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function getNavigationItems(t: TFunction<"translation", undefined>, isAuthenticated: boolean): Array<MenuItem> {
  return [
    {
      label: t("sidemenu.photos"),
      link: "/",
      icon: Photo,
      color: "green",
      // The views the Photos header dropdown switches between.
      activePrefixes: [
        "/",
        "/photos",
        "/favorites",
        "/videos",
        "/recent",
        "/hidden",
        "/archived",
        "/notimestamp",
        "/nolocation",
        "/noalbum",
        "/screenshots",
        "/documents",
        "/memories",
        "/organizing",
      ],
    },
    // The face dashboard belongs to People, which is under Albums
    { label: t("sidemenu.albums"), link: "/album", icon: Album, color: "blue", activePrefixes: ["/album", "/faces"] },
    {
      label: t("sidemenu.roam"),
      link: "/roam",
      icon: ArrowsShuffle,
      color: "grape",
      activePrefixes: ["/roam"],
      phone: false,
    },
    {
      label: t("sidemenu.sharing"),
      link: "/sharing",
      display: isAuthenticated,
      icon: Users,
      color: "red",
    },
    { label: t("photos.deleted"), link: TRASH_LINK, icon: Trash, color: "gray", phone: false },
    {
      label: t("sidemenu.privatespace"),
      link: "/vault",
      display: isAuthenticated,
      icon: Lock,
      color: "grape",
      phone: false,
    },
  ];
}

/** The tabs of the phone's bottom bar: the sections, not the rare destinations. */
export function phoneNavigationItems(items: Array<MenuItem>): Array<MenuItem> {
  return items.filter(item => item.phone !== false);
}
