import { localePath, type Locale } from "@/lib/i18n/config";

/** Only same-site paths, so a crafted link can't bounce someone to another site after sign-in. */
export const safeNext = (value: unknown, lang: Locale) =>
  typeof value === "string" && /^\/(?![/\\])[\w\-/]*$/.test(value) ? value : localePath(lang, "/account");
