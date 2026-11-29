/**
 * Visitor OS detection for the install surfaces (`/download`).
 *
 * The page pre-selects the matching install command so a Linux visitor sees the
 * `curl … | bash` one-liner, a Windows visitor sees the PowerShell
 * `irm … | iex` one-liner, and a Mac visitor sees the macOS command. Detection
 * only ever seeds the initial tab: the manual switcher always wins and is
 * remembered in localStorage (see `lib/useInstallOs.ts`).
 *
 * This module is deliberately free of "use client" and React imports so it can
 * be unit-tested and imported from both the client hook and server code.
 */

export type InstallOs = "macos" | "linux" | "windows";

/**
 * User-agent markers, checked in priority order (Windows first).
 *
 * Windows before Linux matters because the Windows UA string is the only one
 * that has ever carried a competing token ("Windows NT 10.0; Win64; x64"), and
 * matching it first keeps the PowerShell branch unambiguous.
 */
const WINDOWS_MARKERS = [
  "windows nt",
  "windows",
  "win16",
  "win32",
  "win64",
  "windows ce",
  "iemobile",
  "wpdesktop",
  "windows phone",
];

const LINUX_MARKERS = ["linux", "x11", "android", "cros"];

const MAC_MARKERS = ["macintosh", "mac os x", "mac os", "macppc", "mac ppc", "intel mac"];

/**
 * Map a user-agent string to one of the three install targets.
 *
 * Returns `null` for an empty or unrecognised string so callers can render a
 * neutral "we couldn't detect your OS" state instead of guessing.
 */
export function detectOs(ua: string): InstallOs | null {
  const value = (ua ?? "").toLowerCase();
  if (!value.trim()) return null;

  if (WINDOWS_MARKERS.some((marker) => value.includes(marker))) return "windows";

  const isMac = MAC_MARKERS.some((marker) => value.includes(marker));
  if (!isMac && LINUX_MARKERS.some((marker) => value.includes(marker))) return "linux";
  if (isMac) return "macos";

  return null;
}

/** Display label per OS, used in tabs, copy and aria labels. */
export const INSTALL_OS_LABEL: Record<InstallOs, string> = {
  macos: "macOS",
  linux: "Linux",
  windows: "Windows",
};

/**
 * Tab order shared by every OS switcher on the install page.
 *
 * Windows, Linux, macOS on purpose: it matches the reading order of the OS
 * picker in the install card, where the first tab should be the widest-audience
 * desktop target rather than the OS the maintainers happen to use. This is the
 * display order only; `detectOs` still ranks Windows first for matching.
 */
export const INSTALL_OS_ORDER: InstallOs[] = ["windows", "linux", "macos"];

/** localStorage key holding a manually pinned OS choice. */
export const INSTALL_OS_STORAGE_KEY = "rayu-install-os";

/** Narrow unknown values (localStorage, URL params) to an InstallOs. */
export function isInstallOs(value: unknown): value is InstallOs {
  return (
    typeof value === "string" &&
    (INSTALL_OS_ORDER as readonly string[]).includes(value)
  );
}
