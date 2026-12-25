"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { localePath, type Locale } from "@/lib/i18n/config";
import { claimStage, live, useSlot, type SceneData } from "./store";

const StageCanvas = dynamic(() => import("./canvas"), { ssr: false });

function capability(): "off" | "low" | "full" {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "off";
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return "off";
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: !location.search.includes("force3d") });
  if (!gl) return "off";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return matchMedia("(pointer: coarse)").matches || (nav.deviceMemory ?? 8) <= 4 || navigator.hardwareConcurrency <= 4 ? "low" : "full";
}

/**
 * The one WebGL canvas for the whole storefront. It lives in a detached element that is moved into whichever
 * page slot asks for it, so the scene survives navigation while scrolling and layout stay native.
 */
export function Stage({ lang, labels }: { lang: Locale; labels: string[] }) {
  const router = useRouter();
  const slot = useSlot();
  const [tier, setTier] = useState<"wait" | "off" | "low" | "full">("wait");
  const [host] = useState(() => { if (typeof document === "undefined") return null; const d = document.createElement("div"); d.className = "stage-host"; return d; });
  const [visible, setVisible] = useState(true);
  const [last, setLast] = useState<SceneData | null>(null);
  if (slot && slot.data !== last) setLast(slot.data);

  // Only pages with a slot ever load 3D, and only after the page itself has finished loading. Phones also wait for
  // the first scroll or touch: until then the still looks the same, and someone who goes straight to search pays nothing.
  useEffect(() => {
    if (!slot || tier !== "wait") return;
    let idle = 0, timer = 0;
    const phone = matchMedia("(pointer: coarse)").matches && !location.search.includes("force3d");
    const signs = ["scroll", "touchstart", "pointerdown"] as const;
    const drop = () => signs.forEach((n) => window.removeEventListener(n, begin));
    const start = () => {
      if (phone && scrollY === 0) signs.forEach((n) => window.addEventListener(n, begin, { passive: true, once: true }));
      else begin();
    };
    const begin = () => {
      drop();
      const go = () => { const c = capability(); if (c === "off") document.documentElement.dataset["3d"] = "off"; setTier(c); };
      if ("requestIdleCallback" in window) idle = requestIdleCallback(go, { timeout: 2500 }); else timer = setTimeout(go, 400) as unknown as number;
    };
    if (document.readyState === "complete") start(); else window.addEventListener("load", start, { once: true });
    return () => { drop(); window.removeEventListener("load", start); if (idle) cancelIdleCallback(idle); clearTimeout(timer); };
  }, [slot, tier]);

  useLayoutEffect(() => {
    if (!slot || !host) return;
    slot.el.append(host);
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    seen.observe(slot.el);
    return () => { seen.disconnect(); host.remove(); };
  }, [slot, host]);

  useEffect(() => {
    live.lang = lang;
    if (location.search.includes("force3d")) (window as unknown as { vaidora: object }).vaidora = Object.assign(live, { claim: claimStage });
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; live.pointerX = (e.clientX / innerWidth) * 2 - 1; live.pointerY = (e.clientY / innerHeight) * 2 - 1; live.wake(); };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [lang]);

  const open = useCallback((slug: string) => router.push(localePath(lang, `/category/${slug}`)), [router, lang]);
  const ready = useCallback(() => { document.documentElement.dataset["3d"] = "on"; }, []);
  if (!host || !last || (tier !== "low" && tier !== "full")) return null;
  return createPortal(<StageCanvas data={last} active={Boolean(slot) && visible} low={tier === "low"} labels={labels} onOpen={open} onReady={ready} />, host);
}
