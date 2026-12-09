"use client";

// "Add to home screen" state, shared by the home banner and the Settings row.
// Android/desktop Chrome fire `beforeinstallprompt` once per page load; we keep it so a
// button can open the real install dialog later. iPhone has no such event, so we show steps.
import { useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** installed = already opened from the home screen; prompt = one-tap install (Android);
 *  ios = show Share → Add to Home Screen steps; other = browser can't be helped automatically. */
export type InstallMode = "installed" | "prompt" | "ios" | "other";

let deferred: InstallEvent | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own friendly banner instead of Chrome's mini-bar
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    justInstalled = true;
    notify();
  });
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, so also check for touch.
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

function getMode(): InstallMode {
  if (justInstalled || isStandalone()) return "installed";
  if (deferred) return "prompt";
  if (isIos()) return "ios";
  return "other";
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** null while rendering on the server (we only know the device in the browser). */
export function useInstallMode(): InstallMode | null {
  return useSyncExternalStore(subscribe, getMode, () => null);
}

/** Opens Chrome's install dialog. Returns true if the student said yes. */
export async function promptInstall() {
  if (!deferred) return false;
  const e = deferred;
  deferred = null; // the event can only be used once
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === "accepted") justInstalled = true;
  notify();
  return outcome === "accepted";
}

// Banner "Not now" memory: hide it for 30 days.
const DISMISS_KEY = "lv-install-dismissed";
const DISMISS_DAYS = 30;

export function wasDismissedRecently(now = Date.now()) {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return at > 0 && now - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

export function rememberDismiss() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // private mode: banner just comes back next time
  }
}
