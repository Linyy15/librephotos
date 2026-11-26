import { PasswordInput as MantinePasswordInput, type PasswordInputProps } from "@mantine/core";
import React from "react";
import { useTranslation } from "react-i18next";

/**
 * Mantine's PasswordInput with its show/hide button named in the UI language
 * (1.6.0.32).
 *
 * The button's accessible name used to be Mantine's English default
 * ("Toggle password visibility"), the one control on an otherwise Chinese form
 * that a screen reader still read in English. Every form in the app uses this
 * wrapper, so the label follows the site language like the rest of the page.
 */
export function PasswordInput(props: PasswordInputProps) {
  const { t } = useTranslation();
  return <MantinePasswordInput {...props} visibilityToggleButtonProps={{ "aria-label": t("showhidepassword") }} />;
}
