/**
 * Shared RayuCode Desktop installer definitions for macOS, Linux, and Windows.
 *
 * Mirrors `lib/cliInstallers.ts` as the single source of truth for the
 * Desktop section on `/download`, docs, and tests.
 */

export type DesktopOs = "macos" | "linux" | "windows";

export interface DesktopInstallOption {
  os: DesktopOs;
  label: string;
  cmd: string;
  note: string;
  scriptPath: string;
  scriptLabel: string;
  formats: string;
  uninstallCmd: string;
}

export const DESKTOP_RELEASES_URL =
  "https://github.com/Choeng-Rayu/rayucode-app/releases";

export const DESKTOP_INSTALL_OPTIONS: Record<DesktopOs, DesktopInstallOption> =
  {
    macos: {
      os: "macos",
      label: "macOS",
      cmd: "curl -fsSL https://rayucode.com/desktop | bash",
      note: "The installer checks the SHA-256 checksum and adds RayuCode to your Applications folder. It then clears the macOS quarantine flag.",
      scriptPath: "/install-desktop.sh",
      scriptLabel: "install-desktop.sh",
      formats: ".dmg · .zip (Apple Silicon & Intel)",
      uninstallCmd:
        "curl -fsSL https://rayucode.com/desktop | bash -s -- --uninstall",
    },
    linux: {
      os: "linux",
      label: "Linux",
      cmd: "curl -fsSL https://rayucode.com/desktop | bash",
      note: "Installs verified AppImage + desktop entry (no sudo). Add -s -- --format tar.gz, deb, or rpm for portable archives or native packages.",
      scriptPath: "/install-desktop.sh",
      scriptLabel: "install-desktop.sh",
      formats: ".AppImage · .tar.gz · .deb · .rpm (x64 & arm64)",
      uninstallCmd:
        "curl -fsSL https://rayucode.com/desktop | bash -s -- --uninstall",
    },
    windows: {
      os: "windows",
      label: "Windows",
      cmd: "irm https://rayucode.com/install-desktop.ps1 | iex",
      note: "Downloads the NSIS setup .exe (or portable .zip with -Portable), verifies SHA-256 against SHA256SUMS, and installs.",
      scriptPath: "/install-desktop.ps1",
      scriptLabel: "install-desktop.ps1",
      formats: "NSIS .exe · Portable .zip · Store .appx (x64 & arm64)",
      uninstallCmd: "Settings → Apps → RayuCode → Uninstall",
    },
  };

export const DESKTOP_OS_ORDER: DesktopOs[] = ["macos", "linux", "windows"];

export function getDesktopInstallOption(os: DesktopOs): DesktopInstallOption {
  return DESKTOP_INSTALL_OPTIONS[os];
}
