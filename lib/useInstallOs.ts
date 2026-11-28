"use client";

import { useCallback, useEffect, useState } from "react";
import {
  detectOs,
  INSTALL_OS_STORAGE_KEY,
  isInstallOs,
  type InstallOs,
} from "./installOs";

/** `unknown` until the browser has been consulted (first paint is SSR-safe). */
export type ResolvedOs = InstallOs | "unknown";

export interface UseInstallOsResult {
  /** OS currently driving the install commands; "unknown" before mount. */
  os: ResolvedOs;
  /** What the user agent says, once detected. Null when unknown or not yet read. */
  detected: InstallOs | null;
  /** True when the visitor chose an OS manually (persisted in localStorage). */
  userPinned: boolean;
  /** Pin an OS: updates state and writes localStorage. */
  setOs: (next: InstallOs) => void;
}

function readStoredOs(): InstallOs | null {
  try {
    const raw = window.localStorage.getItem(INSTALL_OS_STORAGE_KEY);
    return isInstallOs(raw) ? raw : null;
  } catch {
    return null;
  }
}

function writeStoredOs(os: InstallOs): void {
  try {
    window.localStorage.setItem(INSTALL_OS_STORAGE_KEY, os);
  } catch {
    // Private mode or a blocked storage partition: the in-memory choice still works.
  }
}

/**
 * Resolve the visitor's OS after hydration.
 *
 * The first render always reports `os: "unknown"` so the server markup and the
 * first client paint agree; the effect then applies a pinned choice from
 * localStorage (which overrides detection) or the detected user agent.
 */
export function useInstallOs(): UseInstallOsResult {
  const [os, setOsState] = useState<ResolvedOs>("unknown");
  const [detected, setDetected] = useState<InstallOs | null>(null);
  const [userPinned, setUserPinned] = useState(false);

  useEffect(() => {
    const stored = readStoredOs();
    if (stored) {
      setOsState(stored);
      setUserPinned(true);
      return;
    }

    const guess = detectOs(navigator.userAgent);
    setDetected(guess);
    setOsState(guess ?? "unknown");
  }, []);

  const setOs = useCallback((next: InstallOs) => {
    setOsState(next);
    setUserPinned(true);
    writeStoredOs(next);
  }, []);

  return { os, detected, userPinned, setOs };
}
