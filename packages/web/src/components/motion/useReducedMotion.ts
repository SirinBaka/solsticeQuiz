import { useSyncExternalStore } from "react";
import { MOTION_PREFERENCE_EVENT, REDUCED_MOTION_QUERY, prefersReducedMotion } from "./motionHelper";

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(REDUCED_MOTION_QUERY);
  media?.addEventListener("change", onChange);
  window.addEventListener(MOTION_PREFERENCE_EVENT, onChange);
  return () => {
    media?.removeEventListener("change", onChange);
    window.removeEventListener(MOTION_PREFERENCE_EVENT, onChange);
  };
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}
