"use client";
/** Tells the 3D stage, if it is running, that something was added. A no-op without 3D. */
export function dropInBasket() {
  window.dispatchEvent(new CustomEvent("vaidora:drop"));
}
