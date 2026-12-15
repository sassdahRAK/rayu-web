/**
 * The install catalog: every Rayu surface on one page.
 *
 * Products shown by `/download`:
 *  - `desktop` — the Electron/desktop app (macOS, Linux, Windows)
 *  - `cli`     — Rayu CLI, v3 (Rust, recommended) or Legacy v2 (Node)
 *  - `vscode`  — the VS Code extension (no OS-specific command)
 *  - `studio`  — Rayu Studio in the browser (nothing to install)
 *
 * This module holds no commands of its own for desktop/CLI: it delegates to
 * `lib/desktopInstallers.ts` and `lib/cliInstallers.ts`, so the page, docs and
 * tests cannot drift apart. It is React-free (no icons, no "use client") so it
 * can be unit-tested in the node environment.
 */

import {
  CLI_CHANNEL_META,
  getCliInstallOption,
  type CliChannel,
  type CliChannelMeta,
  type CliInstallOption,
} from "./cliInstallers";
import {
  DESKTOP_RELEASES_URL,
  getDesktopInstallOption,
  type DesktopInstallOption,
} from "./desktopInstallers";
import type { InstallOs } from "./installOs";

export type ProductId = "desktop" | "cli" | "vscode" | "studio";

export const PRODUCT_ORDER: ProductId[] = ["desktop", "cli", "vscode", "studio"];

/** Icon key the page maps onto a lucide component. */
export type ProductIcon = "desktop" | "terminal" | "code" | "globe";

interface ProductBase {
  id: ProductId;
  name: string;
  /** Mono eyebrow line: platform + artefact summary. */
  eyebrow: string;
  /** One or two factual sentences. */
  blurb: string;
  /** Single sentence for the compact surface cards. */
  oneLiner: string;
  /** Short sub-label for the product switcher buttons. */
  shortLabel: string;
  /** Mono platform list for the "pick your surface" cards. */
  platforms: string;
  icon: ProductIcon;
  /** Optional pill: "Recommended", "Legacy", … */
  badge?: string;
  /** True when the install command depends on the visitor's OS. */
  osDependent: boolean;
}

export interface DesktopProduct extends ProductBase {
  id: "desktop";
  osDependent: true;
  /** Desktop release version, shown as a chip next to the OS picker. */
  version: string;
  releasesUrl: string;
  byOs: Record<InstallOs, DesktopInstallOption>;
}

export interface CliChannelEntry {
  meta: CliChannelMeta;
  options: Record<InstallOs, CliInstallOption>;
}

export interface CliProduct extends ProductBase {
  id: "cli";
  osDependent: true;
  defaultChannel: Extract<CliChannel, "v3">;
  channels: Record<CliChannel, CliChannelEntry>;
}

export interface VscodeProduct extends ProductBase {
  id: "vscode";
  osDependent: false;
  /** Opens the extension card in the local VS Code (one click). */
  protocolUrl: string;
  marketplaceUrl: string;
  /** Terminal alternative. */
  installCommand: string;
  /** Minimum supported VS Code version, as published in the docs. */
  requirement: string;
  docsPath: string;
}

export interface StudioProduct extends ProductBase {
  id: "studio";
  osDependent: false;
  url: string;
  /** Typed inside an existing CLI / VS Code session to attach it to Studio. */
  webBridgeCommand: string;
  facts: readonly string[];
}

export type Product =
  | DesktopProduct
  | CliProduct
  | VscodeProduct
  | StudioProduct;

const desktop: DesktopProduct = {
  id: "desktop",
  name: "RayuCode Desktop",
  eyebrow: "Desktop app · macOS, Linux, Windows",
  blurb:
    "A standalone workspace with the verified Rust engine bundled in, so there is no separate Node.js or engine setup. Install from the script below or pick a native package from GitHub Releases.",
  oneLiner: "The full workspace, engine bundled in.",
  shortLabel: "Desktop · all OS",
  platforms: "macOS · Linux · Windows",
  icon: "desktop",
  osDependent: true,
  version: "1.0.0",
  releasesUrl: DESKTOP_RELEASES_URL,
  byOs: {
    macos: getDesktopInstallOption("macos"),
    linux: getDesktopInstallOption("linux"),
    windows: getDesktopInstallOption("windows"),
  },
};

const cli: CliProduct = {
  id: "cli",
  name: "Rayu CLI",
  eyebrow: "Command line · v3 Rust · macOS, Linux, Windows",
  blurb:
    "One native binary with zero Node.js dependency and SHA-256 verified updates. The same agent runs in your terminal, over SSH, or headless in CI.",
  oneLiner: "One native binary, no Node.js needed.",
  shortLabel: "CLI · v3 Rust",
  platforms: "macOS · Linux · Windows",
  icon: "terminal",
  badge: CLI_CHANNEL_META.v3.badge,
  osDependent: true,
  defaultChannel: "v3",
  channels: {
    v3: {
      meta: CLI_CHANNEL_META.v3,
      options: {
        macos: getCliInstallOption("v3", "macos"),
        linux: getCliInstallOption("v3", "linux"),
        windows: getCliInstallOption("v3", "windows"),
      },
    },
    legacy: {
      meta: CLI_CHANNEL_META.legacy,
      options: {
        macos: getCliInstallOption("legacy", "macos"),
        linux: getCliInstallOption("legacy", "linux"),
        windows: getCliInstallOption("legacy", "windows"),
      },
    },
  },
};

const vscode: VscodeProduct = {
  id: "vscode",
  name: "VS Code extension",
  eyebrow: "Editor · RayuCode.rayucode · Marketplace",
  blurb:
    "The same agent inside Visual Studio Code: editor tabs, session history, an editor-native diff view, and every slash command the CLI has. It signs in separately from the CLI.",
  oneLiner: "The same agent inside your editor.",
  shortLabel: "VS Code · extension",
  platforms: "VS Code 1.106+ · macOS · Linux · Windows",
  icon: "code",
  osDependent: false,
  protocolUrl: "vscode:extension/RayuCode.rayucode",
  marketplaceUrl:
    "https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode",
  installCommand: "code --install-extension RayuCode.rayucode",
  requirement: "VS Code 1.106+",
  docsPath: "/docs/17-vscode-extension",
};

const studio: StudioProduct = {
  id: "studio",
  name: "Rayu Studio",
  eyebrow: "Browser · studio.rayucode.com · nothing to install",
  blurb:
    "Runs in your browser with your Rayu account and credits. Connect a CLI or VS Code session you already have running and drive it from the browser.",
  oneLiner: "Rayu in the browser, nothing to install.",
  shortLabel: "Studio · browser",
  platforms: "Any modern browser · no install",
  icon: "globe",
  osDependent: false,
  url: "https://studio.rayucode.com",
  webBridgeCommand: "/web-bridge",
  facts: [
    "Same Rayu account and credits",
    "Attach a running CLI or VS Code session with /web-bridge",
    "Nothing to download",
  ],
};

/**
 * The catalog itself. Each property is checked against its own interface via
 * `satisfies` so `PRODUCTS.cli` keeps its concrete type (channels, byOs) while
 * `PRODUCTS[id]` for a `ProductId` still yields the union.
 */
export const PRODUCTS = {
  desktop,
  cli,
  vscode,
  studio,
} satisfies Record<ProductId, Product>;

/** Shell that the given OS's install command is typed into. */
export function shellLabel(os: InstallOs): string {
  switch (os) {
    case "macos":
      return "zsh / bash";
    case "linux":
      return "bash";
    case "windows":
      return "PowerShell";
  }
}

/** Prompt character shown inside the copy box for the given OS. */
export function promptFor(os: InstallOs): string {
  switch (os) {
    case "macos":
      return "% ";
    case "linux":
      return "$ ";
    case "windows":
      return "PS> ";
  }
}

/** Primary install command for a product, used by the surface cards. */
export function installCommandFor(
  id: ProductId,
  os: InstallOs,
  channel: CliChannel = "v3",
): string {
  switch (id) {
    case "desktop":
      return PRODUCTS.desktop.byOs[os].cmd;
    case "cli":
      return PRODUCTS.cli.channels[channel].options[os].cmd;
    case "vscode":
      return PRODUCTS.vscode.installCommand;
    case "studio":
      return PRODUCTS.studio.webBridgeCommand;
  }
}
