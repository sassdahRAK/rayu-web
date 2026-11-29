/**
 * Shared CLI installer definitions for RayuCode v3 (Rust, recommended) and
 * Rayu CLI Legacy v2 (Node.js).
 *
 * Single source of truth consumed by `/download`, `InstallVideoAnimation`,
 * and `HeroCTA` so every install/uninstall command and script link stays in sync.
 */

export type CliOs = "macos" | "linux" | "windows";
export type CliChannel = "v3" | "legacy";

export interface CliInstallOption {
  os: CliOs;
  label: string;
  cmd: string;
  note: string;
  scriptPath: string;
  scriptLabel: string;
  installDir: string;
  uninstallCmd: string;
}

export interface CliChannelMeta {
  id: CliChannel;
  label: string;
  /** Release version of the channel, shown in the version picker. */
  version: string;
  shortLabel: string;
  badge: string;
  subtitle: string;
  summary: string;
  npmFallbackCmd?: string;
}

export const CLI_CHANNEL_META: Record<CliChannel, CliChannelMeta> = {
  v3: {
    id: "v3",
    label: "RayuCode v3 (Rust)",
    version: "3.0.0",
    shortLabel: "v3 · Rust",
    badge: "Recommended",
    subtitle: "rayu · standalone Rust binary · macOS, Linux, Windows",
    summary:
      "Fast standalone native binary with zero Node.js dependency and built-in SHA-256 verified updates (`rayu update`).",
  },
  legacy: {
    id: "legacy",
    label: "Legacy v2 (Node.js)",
    version: "2.5.3",
    shortLabel: "Legacy · Node v2",
    badge: "Legacy",
    subtitle: "rayu · legacy Node.js CLI · macOS, Linux, Windows",
    summary:
      "Prefer the previous Node.js CLI? Install it directly with the legacy script below. Running `rayu update` later upgrades smoothly to v3 and preserves the old binary as `rayu-legacy`.",
    npmFallbackCmd: "npm install -g @rayu-dev/rayu-cli",
  },
};

export const CLI_INSTALL_OPTIONS: Record<
  CliChannel,
  Record<CliOs, CliInstallOption>
> = {
  v3: {
    macos: {
      os: "macos",
      label: "macOS",
      cmd: "curl -fsSL https://rayucode.com/install | bash",
      note: "Standalone Rust binary. Installs into ~/.local/bin, no sudo needed.",
      scriptPath: "/install.sh",
      scriptLabel: "install.sh",
      installDir: "~/.local/bin",
      uninstallCmd: "curl -fsSL https://rayucode.com/install | bash -s -- --uninstall",
    },
    linux: {
      os: "linux",
      label: "Linux",
      cmd: "curl -fsSL https://rayucode.com/install | bash",
      note: "Standalone Rust binary. Installs into ~/.local/bin, no sudo needed.",
      scriptPath: "/install.sh",
      scriptLabel: "install.sh",
      installDir: "~/.local/bin",
      uninstallCmd: "curl -fsSL https://rayucode.com/install | bash -s -- --uninstall",
    },
    windows: {
      os: "windows",
      label: "Windows",
      cmd: "irm https://rayucode.com/install.ps1 | iex",
      note: "Windows PowerShell 5.1 or PowerShell 7. Installs into %LOCALAPPDATA%\\rayu\\bin, no admin needed.",
      scriptPath: "/install.ps1",
      scriptLabel: "install.ps1",
      installDir: "%LOCALAPPDATA%\\rayu\\bin",
      uninstallCmd:
        "irm https://rayucode.com/install.ps1 -OutFile install.ps1; .\\install.ps1 -Uninstall",
    },
  },
  legacy: {
    macos: {
      os: "macos",
      label: "macOS",
      cmd: "curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash",
      note: "Legacy Node.js v2 CLI. Installs into ~/.rayu/bin (provisions Node automatically if needed).",
      scriptPath: "/install-rayu-legacy.sh",
      scriptLabel: "install-rayu-legacy.sh",
      installDir: "~/.rayu/bin",
      uninstallCmd:
        "curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash -s -- --uninstall",
    },
    linux: {
      os: "linux",
      label: "Linux",
      cmd: "curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash",
      note: "Legacy Node.js v2 CLI. Installs into ~/.rayu/bin (provisions Node automatically if needed).",
      scriptPath: "/install-rayu-legacy.sh",
      scriptLabel: "install-rayu-legacy.sh",
      installDir: "~/.rayu/bin",
      uninstallCmd:
        "curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash -s -- --uninstall",
    },
    windows: {
      os: "windows",
      label: "Windows",
      cmd: "irm https://rayucode.com/install-rayu-legacy.ps1 | iex",
      note: "Legacy Node.js v2 CLI for PowerShell 5.1 / 7. Installs into %USERPROFILE%\\.rayu\\bin.",
      scriptPath: "/install-rayu-legacy.ps1",
      scriptLabel: "install-rayu-legacy.ps1",
      installDir: "%USERPROFILE%\\.rayu\\bin",
      uninstallCmd:
        "irm https://rayucode.com/install-rayu-legacy.ps1 -OutFile install-rayu-legacy.ps1; .\\install-rayu-legacy.ps1 -Uninstall",
    },
  },
};

export const CLI_OS_ORDER: CliOs[] = ["macos", "linux", "windows"];

export function getCliInstallOption(
  channel: CliChannel,
  os: CliOs,
): CliInstallOption {
  return CLI_INSTALL_OPTIONS[channel][os];
}

/**
 * Determine initial CLI channel from URL hash or query string so deep links
 * like `/download#legacy` or `/download?version=legacy` open directly on the
 * Legacy v2 installer tab.
 */
export function resolveInitialCliChannel(
  hash: string,
  search: string,
): CliChannel {
  const normalizedHash = hash.replace(/^#/, "").trim().toLowerCase();
  if (normalizedHash === "legacy" || normalizedHash === "lagacy") {
    return "legacy";
  }
  const params = new URLSearchParams(search);
  const versionParam = (
    params.get("version") ??
    params.get("channel") ??
    ""
  )
    .trim()
    .toLowerCase();
  if (
    versionParam === "legacy" ||
    versionParam === "lagacy" ||
    versionParam === "v2" ||
    versionParam === "node"
  ) {
    return "legacy";
  }
  return "v3";
}
