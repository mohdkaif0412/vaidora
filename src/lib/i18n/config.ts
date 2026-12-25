export const locales = ["en", "hi"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);

/** English lives at "/", Hindi at "/hi". */
export const localePath = (locale: Locale, path: string) =>
  locale === "en" ? path : path === "/" ? "/hi" : `/hi${path}`;
export const stripLocale = (path: string) => path.replace(/^\/(en|hi)(?=\/|$)/, "") || "/";
