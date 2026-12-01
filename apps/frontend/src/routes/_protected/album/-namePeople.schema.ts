import type { TFunction } from "i18next";
import { z } from "zod";

/** One name per clustered person (1.6.0.50): a name, trimmed, not blank. */
export function makeNamePersonSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { error: t("namepeople.required") })
      .max(512, { error: t("namepeople.toolong") }),
  });
}
