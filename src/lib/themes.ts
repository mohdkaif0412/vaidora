import { Baby, BriefcaseMedical, Citrus, ClipboardCheck, HeartPulse, Pill, SunMedium, type LucideIcon } from "lucide-react";

type Theme = { tint: string; scene: string; strong: string; icon: LucideIcon };
/** Each shelf has its own colour, used on tiles, banners and the drawer itself. */
const THEMES: Record<string, Theme> = {
  "everyday-care": { tint: "#fff0b8", scene: "#ffe07a", strong: "#ffb000", icon: Pill },
  vitamins: { tint: "#ffe4d1", scene: "#ffcfa8", strong: "#ff8a3d", icon: Citrus },
  "baby-care": { tint: "#ffe0ea", scene: "#ffc6d9", strong: "#ff6f9c", icon: Baby },
  "skin-care": { tint: "#ffdfd8", scene: "#ffc0b3", strong: "#ff6a4d", icon: SunMedium },
  devices: { tint: "#dbe9ff", scene: "#b9d6ff", strong: "#5b97ff", icon: HeartPulse },
  "first-aid": { tint: "#cdf4f3", scene: "#a5ebe9", strong: "#15bdbd", icon: BriefcaseMedical },
  prescription: { tint: "#d3f7e2", scene: "#b4f0cf", strong: "#1fc47b", icon: ClipboardCheck },
};
export const themeOf = (slug: string): Theme => THEMES[slug] ?? THEMES["everyday-care"];
/** A soft version of a pack's own label colour, so every card is different but related. */
export const softTint = (hex: string, amount = 20) => `color-mix(in srgb, ${hex} ${amount}%, white)`;
/** White or ink, whichever reads better on this colour. */
export function readableOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? "#0a2a1f" : "#ffffff";
}
