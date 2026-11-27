"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Glyph from "../_home/Glyph";
import s from "./download.module.css";
import {
  CodeXml,
  History,
  Monitor,
  SquareTerminal,
  Sparkles,
} from "lucide-react";
import InstallVideoAnimation from "./InstallVideoAnimation";
import VSCodeVideoAnimation from "./VSCodeVideoAnimation";
import {
  CLI_CHANNEL_META,
  CLI_OS_ORDER,
  getCliInstallOption,
  resolveInitialCliChannel,
  type CliChannel,
  type CliOs,
} from "@/lib/cliInstallers";
import {
  DESKTOP_OS_ORDER,
  DESKTOP_RELEASES_URL,
  getDesktopInstallOption,
} from "@/lib/desktopInstallers";

/**
 * /download — Rayu Code installation page.
 *
 * Provides two primary ways to run Rayu:
 *  1. CLI: Channel switcher (RayuCode v3 Rust recommended vs Legacy Node v2) +
 *     OS-tabbed one-liners (macOS, Linux, Windows), accompanied by an
 *     interactive terminal video walkthrough and legacy migration/uninstall help.
 *  2. VS Code extension: Visual Studio Marketplace one-click protocol link, web link,
 *     and `code --install-extension` terminal command.
 */

// Protocol link to immediately open the extension card in the user's local VS Code
const VSCODE_PROTOCOL_URL = "vscode:extension/RayuCode.rayucode";

// Public Visual Studio Marketplace listing
const VSCODE_MARKETPLACE_URL =
  "https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode";

// CLI command to install the extension directly from any terminal
const VSCODE_CLI_COMMAND = "code --install-extension RayuCode.rayucode";

export default function DownloadPage() {
  // Selected CLI release channel (v3 Rust default, or Legacy Node v2 via tab or /download#legacy)
  const [channel, setChannel] = useState<CliChannel>("v3");

  // Selected OS state — shared and synchronized with the CLI video player
  const [os, setOs] = useState<CliOs>("macos");

  // Key of the command that was recently copied to clipboard
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Sync deep links like /download#legacy or /download?version=legacy after mount
  useEffect(() => {
    const syncFromLocation = () => {
      const resolved = resolveInitialCliChannel(
        window.location.hash,
        window.location.search,
      );
      if (resolved === "legacy") {
        setChannel("legacy");
      }
    };
    syncFromLocation();
    window.addEventListener("hashchange", syncFromLocation);
    return () => window.removeEventListener("hashchange", syncFromLocation);
  }, []);

  /**
   * Copies text to clipboard and displays temporary "Copied" feedback.
   */
  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2200);
      },
      () => {},
    );
  }

  function selectChannel(next: CliChannel) {
    setChannel(next);
    setCopiedKey(null);
  }

  function handleTabKeyDown<T extends string>(
    e: React.KeyboardEvent,
    items: readonly T[],
    current: T,
    onSelect: (next: T) => void,
    idPrefix: string,
  ) {
    const idx = items.indexOf(current);
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (idx - 1 + items.length) % items.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = items.length - 1;
    if (nextIdx === -1) return;
    e.preventDefault();
    const nextItem = items[nextIdx];
    onSelect(nextItem);
    document.getElementById(`${idPrefix}${nextItem}`)?.focus();
  }

  const channelMeta = CLI_CHANNEL_META[channel];
  const tab = getCliInstallOption(channel, os);
  const desktopTab = getDesktopInstallOption(os);

  /**
   * Helper component to render a styled terminal command with a Copy button.
   */
  const cmd = (text: string, k: string, label: string) => (
    <span className="cmd">
      <span>
        <span className="p">$</span> <code>{text}</code>
      </span>
      <button
        className="copy"
        type="button"
        data-on={copiedKey === k}
        onClick={() => copy(text, k)}
        aria-label={label}
      >
        {copiedKey === k ? "Copied" : "Copy"}
      </button>
    </span>
  );

  return (
    <main className={s.page}>
      <div className="c">
        {/* Page Hero Header */}
        <header className={s.head}>
          <span className="label">
            <Glyph />
            Install
          </span>
          <h1 className="d-lg">
            Install Rayu Code in <em className="s">one</em> command.
          </h1>
          <p className="lead">
            Run the CLI in your terminal, open the Desktop app on macOS, Linux,
            or Windows, or use the VS Code extension inside your editor.
          </p>
        </header>

        {/* ── Side-by-Side Installation Grid (CLI on Left, VS Code on Right) ── */}
        <div className={s.grid2}>
          {/* ── Section 1: Rayu CLI (macOS, Linux, Windows + v3 / Legacy v2) ── */}
          <section className={s.block} id="legacy" aria-labelledby="dl-cli">
            <div className={s.blockHead}>
              <div className={s.blockTitle}>
                <span className={s.icon} aria-hidden="true">
                  <SquareTerminal size={20} strokeWidth={1.6} />
                </span>
                <div>
                  <h2 className="t-md" id="dl-cli">
                    Rayu CLI
                  </h2>
                  <p>{channelMeta.subtitle}</p>
                </div>
              </div>

              {/* Operating System Tab Switcher */}
              <div className={s.seg} role="tablist" aria-label="Operating system">
                {CLI_OS_ORDER.map((osId) => {
                  const opt = getCliInstallOption(channel, osId);
                  return (
                    <button
                      key={osId}
                      type="button"
                      role="tab"
                      id={`os-${osId}`}
                      aria-selected={os === osId}
                      tabIndex={os === osId ? 0 : -1}
                      onKeyDown={(e) =>
                        handleTabKeyDown(
                          e,
                          CLI_OS_ORDER,
                          os,
                          (next) => {
                            setOs(next);
                            setCopiedKey(null);
                          },
                          "os-",
                        )
                      }
                      onClick={() => {
                        setOs(osId);
                        setCopiedKey(null);
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Version Channel Switcher: RayuCode v3 (Rust) vs Legacy v2 (Node) */}
            <div className={s.channelRow}>
              <div
                className={s.channelSeg}
                role="tablist"
                aria-label="CLI version"
              >
                {(["v3", "legacy"] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    role="tab"
                    id={`channel-${ch}`}
                    aria-selected={channel === ch}
                    tabIndex={channel === ch ? 0 : -1}
                    onKeyDown={(e) =>
                      handleTabKeyDown(
                        e,
                        ["v3", "legacy"] as const,
                        channel,
                        selectChannel,
                        "channel-",
                      )
                    }
                    onClick={() => selectChannel(ch)}
                  >
                    <span>{CLI_CHANNEL_META[ch].shortLabel}</span>
                    <span
                      className={
                        ch === "legacy"
                          ? `${s.channelPill} ${s.channelPillLegacy}`
                          : s.channelPill
                      }
                    >
                      {CLI_CHANNEL_META[ch].badge}
                    </span>
                  </button>
                ))}
              </div>
              <span className="small" style={{ color: "var(--muted)" }}>
                {channel === "v3"
                  ? "Prefer the older Node CLI? Switch to Legacy."
                  : "Using legacy Node.js v2 installer"}
              </span>
            </div>

            {/* Subtle contextual notice when Legacy v2 is active */}
            {channel === "legacy" && (
              <div className={s.legacyBanner} role="note">
                <div className={s.legacyBannerTop}>
                  <span className={s.legacyBannerTitle}>
                    <History size={14} aria-hidden="true" />
                    Legacy Node.js CLI (v2)
                  </span>
                  <button
                    type="button"
                    className={s.legacySwitchBtn}
                    onClick={() => selectChannel("v3")}
                  >
                    Switch to v3 (Rust) →
                  </button>
                </div>
                <p style={{ margin: 0 }}>
                  For users who prefer the previous Node.js CLI. You can upgrade
                  to v3 anytime with <code>rayu update</code> — your legacy CLI
                  is safely renamed to <code>rayu-legacy</code> and you&rsquo;ll
                  be asked whether to keep or remove it.
                </p>
              </div>
            )}

            <div
              id="os-panel"
              role="tabpanel"
              aria-labelledby={`channel-${channel} os-${tab.os}`}
            >
              {/* Primary Command Copy Box */}
              {cmd(
                tab.cmd,
                `cli-${channel}-${tab.os}`,
                `Copy ${channelMeta.label} ${tab.label} install command`,
              )}

              <div className={s.meta}>
                <span className="small">
                  <span className={s.dotOk} aria-hidden="true" />
                  {tab.note}
                </span>
                <a className="small" href={tab.scriptPath}>
                  Read {tab.scriptLabel} first
                </a>
              </div>

              {/* Legacy-specific npm alternative & uninstall/migration guide */}
              {channel === "legacy" && (
                <details className={s.legacyDetails}>
                  <summary>
                    Legacy npm install &amp; uninstall options
                  </summary>
                  <div className={s.legacyDetailsBody}>
                    <div>
                      <span className={s.legacySubLabel}>
                        Alternative: install legacy via npm (Node &ge; 18)
                      </span>
                      {cmd(
                        CLI_CHANNEL_META.legacy.npmFallbackCmd!,
                        "legacy-npm",
                        "Copy legacy npm install command",
                      )}
                    </div>
                    <div>
                      <span className={s.legacySubLabel}>
                        Uninstall legacy / rayu-legacy ({tab.label})
                      </span>
                      {cmd(
                        tab.uninstallCmd,
                        `legacy-uninstall-${tab.os}`,
                        `Copy legacy ${tab.label} uninstall command`,
                      )}
                    </div>
                  </div>
                </details>
              )}

              {/* Interactive Terminal Video Walkthrough */}
              <div style={{ marginTop: 20 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 8,
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    className="small"
                    style={{
                      fontWeight: 600,
                      color: "var(--ink)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Sparkles size={14} style={{ color: "var(--primary)" }} />
                    Interactive Video Walkthrough
                  </span>
                  <span className="small" style={{ color: "var(--muted)" }}>
                    Demo for {channelMeta.shortLabel} · {tab.label}
                  </span>
                </div>
                <InstallVideoAnimation
                  os={os}
                  channel={channel}
                  onSelectOs={setOs}
                />
              </div>
            </div>

            <p className={`small ${s.cardFooterNote}`}>
              {channel === "v3" ? (
                <>
                  Then open a new terminal and run <code>rayu</code>. Already
                  using the older Node CLI? Running <code>rayu update</code>{" "}
                  upgrades to v3, renames the old binary to{" "}
                  <code>rayu-legacy</code>, and asks if you want to remove it.{" "}
                  <button
                    type="button"
                    className={s.legacySwitchBtn}
                    onClick={() => selectChannel("legacy")}
                  >
                    Need the legacy Node v2 installer?
                  </button>
                </>
              ) : (
                <>
                  Then open a new terminal and run <code>rayu</code>. Direct
                  legacy scripts:{" "}
                  <a
                    href="/install-rayu-legacy.sh"
                    style={{ textDecoration: "underline" }}
                  >
                    install-rayu-legacy.sh
                  </a>{" "}
                  (macOS/Linux) ·{" "}
                  <a
                    href="/install-rayu-legacy.ps1"
                    style={{ textDecoration: "underline" }}
                  >
                    install-rayu-legacy.ps1
                  </a>{" "}
                  (Windows).
                </>
              )}
            </p>
          </section>

          {/* ── Section 2: VS Code Extension ── */}
          <section className={s.block} aria-labelledby="dl-vscode">
            <div className={s.blockHead}>
              <div className={s.blockTitle}>
                <span className={s.icon} aria-hidden="true">
                  <CodeXml size={20} strokeWidth={1.6} />
                </span>
                <div>
                  <h2 className="t-md" id="dl-vscode">
                    VS Code extension
                  </h2>
                  <p>RayuCode.rayucode · Marketplace</p>
                </div>
              </div>
              <span className="tag">VS Code 1.85+</span>
            </div>

            <p className={s.blockBody}>
              The full Rayu engine inside your editor: chat in editor tabs, a
              sidebar for sessions, providers and MCP servers, and every slash
              command the CLI has.
            </p>

            <div className={s.actions}>
              <a className="hbtn hbtn-primary" href={VSCODE_PROTOCOL_URL}>
                Install in VS Code <Glyph />
              </a>
              <a
                className="hbtn hbtn-white"
                href={VSCODE_MARKETPLACE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on Marketplace
              </a>
            </div>

            <p className="small" style={{ marginTop: 14 }}>
              Opens VS Code on your machine with the install prompt ready. Or from
              a terminal:
            </p>

            {/* VS Code CLI Command */}
            {cmd(
              VSCODE_CLI_COMMAND,
              "vscode-cli",
              "Copy VS Code install command",
            )}

            {/* Interactive VS Code Video Walkthrough */}
            <div style={{ marginTop: 20 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 8,
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <span
                  className="small"
                  style={{
                    fontWeight: 600,
                    color: "var(--ink)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Sparkles size={14} style={{ color: "var(--primary)" }} />
                  Interactive VS Code Walkthrough
                </span>
                <span className="small" style={{ color: "var(--muted)" }}>
                  Marketplace &amp; In-Editor AI Demo
                </span>
              </div>
              <VSCodeVideoAnimation />
            </div>

            <p className={`small ${s.cardFooterNote}`}>
              The extension signs in separately from the CLI. See the{" "}
              <Link
                href="/docs/17-vscode-extension"
                style={{ textDecoration: "underline" }}
              >
                extension guide
              </Link>
              .
            </p>
          </section>
        </div>

        {/* ── Section 2b: RayuCode Desktop App (macOS, Linux, Windows) ── */}
        <section
          className={`${s.block} ${s.desktopWrap}`}
          id="desktop"
          aria-labelledby="dl-desktop"
        >
          <div className={s.blockHead}>
            <div className={s.blockTitle}>
              <span className={s.icon} aria-hidden="true">
                <Monitor size={20} strokeWidth={1.6} />
              </span>
              <div>
                <h2 className="t-md" id="dl-desktop">
                  RayuCode Desktop
                </h2>
                <p>Desktop app · {desktopTab.formats}</p>
              </div>
            </div>

            <div
              className={s.seg}
              role="tablist"
              aria-label="Desktop operating system"
            >
              {DESKTOP_OS_ORDER.map((osId) => {
                const opt = getDesktopInstallOption(osId);
                return (
                  <button
                    key={osId}
                    type="button"
                    role="tab"
                    id={`desktop-os-${osId}`}
                    aria-selected={os === osId}
                    tabIndex={os === osId ? 0 : -1}
                    onKeyDown={(e) =>
                      handleTabKeyDown(
                        e,
                        DESKTOP_OS_ORDER,
                        os,
                        (next) => {
                          setOs(next);
                          setCopiedKey(null);
                        },
                        "desktop-os-",
                      )
                    }
                    onClick={() => {
                      setOs(osId);
                      setCopiedKey(null);
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className={s.blockBody}>
            Standalone Electron workspace backed by the verified Rust{" "}
            <code>rayu</code> engine — no separate Node.js or engine setup
            required.
          </p>

          <div
            id="desktop-os-panel"
            role="tabpanel"
            aria-labelledby={`desktop-os-${desktopTab.os}`}
          >
            {cmd(
              desktopTab.cmd,
              `desktop-${desktopTab.os}`,
              `Copy RayuCode Desktop ${desktopTab.label} install command`,
            )}

            <div className={s.meta}>
              <span className="small">
                <span className={s.dotOk} aria-hidden="true" />
                {desktopTab.note}
              </span>
              <a className="small" href={desktopTab.scriptPath}>
                Read {desktopTab.scriptLabel} first
              </a>
            </div>
          </div>

          <div className={s.actions}>
            <a
              className="hbtn hbtn-white"
              href={DESKTOP_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              All installers on GitHub Releases <Glyph />
            </a>
          </div>

          <p className={`small ${s.cardFooterNote}`}>
            Direct installer scripts:{" "}
            <a
              href="/install-desktop.sh"
              style={{ textDecoration: "underline" }}
            >
              install-desktop.sh
            </a>{" "}
            (macOS/Linux) ·{" "}
            <a
              href="/install-desktop.ps1"
              style={{ textDecoration: "underline" }}
            >
              install-desktop.ps1
            </a>{" "}
            (Windows). For <code>.dmg</code>, <code>.tar.gz</code>,{" "}
            portable <code>.zip</code>, <code>.deb</code>, <code>.rpm</code>, or{" "}
            <code>.appx</code> binary packages, open GitHub Releases.
          </p>
        </section>

        {/* ── Section 3: What's Next (First run, Auth, Pick a model) ── */}
        <section
          className="sec"
          style={{ paddingTop: 100 }}
          aria-labelledby="dl-next"
        >
          <div className="sec-head">
            <span className="label">
              <Glyph kind="cross" />
              What&rsquo;s next
            </span>
            <h2 className="d-lg" id="dl-next">
              Sign in, pick a model, <em className="s">start</em>.
            </h2>
          </div>
          <div className={s.next}>
            {/* Step 1: Check Install */}
            <article className={s.step}>
              <div className={s.stage}>
                <div className={s.mini} aria-hidden="true">
                  <div className={s.mh}>
                    <i />
                    <i />
                    <i />
                    <span>Terminal</span>
                  </div>
                  <div className={s.mb}>
                    <span className={s.g}>$</span> rayu --version{"\n"}
                    <span className={s.g}>✓</span> rayu installed
                  </div>
                </div>
              </div>
              <div className={s.num}>01</div>
              <h3>Check the install</h3>
              <p>
                Open a new terminal and run <code>rayu --version</code>. The
                installer already ran it once before reporting success.
              </p>
              <Link
                className={`hbtn hbtn-text ${s.more}`}
                href="/docs/01-installation"
              >
                Installation guide →
              </Link>
            </article>

            {/* Step 2: Browser Sign In */}
            <article className={s.step}>
              <div className={s.stage}>
                <div className={s.mini} aria-hidden="true">
                  <div className={s.mh}>
                    <i />
                    <i />
                    <i />
                    <span>rayucode.com/cli-login</span>
                  </div>
                  <div className={s.mb}>
                    Signed in to Rayu as{"\n"}you@example.com.
                  </div>
                </div>
              </div>
              <div className={s.num}>02</div>
              <h3>Sign in</h3>
              <p>
                Run <code>rayu</code> and choose Sign in. Your browser opens,
                you approve with Google, and the terminal finishes on its own.
                Or set <code>RAYU_API_KEY</code> in your environment.
              </p>
              <Link
                className={`hbtn hbtn-text ${s.more}`}
                href="/docs/02-quickstart"
              >
                Quickstart →
              </Link>
            </article>

            {/* Step 3: Model Picker */}
            <article className={s.step}>
              <div className={s.stage}>
                <div className={s.mini} aria-hidden="true">
                  <div className={s.mh}>
                    <i />
                    <i />
                    <i />
                    <span>/model</span>
                  </div>
                  <div className={s.mb}>
                    › /model{"\n"} Type to filter…{"\n"}
                    <span className={s.g}>✓</span> model switched
                  </div>
                </div>
              </div>
              <div className={s.num}>03</div>
              <h3>Pick a model</h3>
              <p>
                Run <code>/model</code> to choose from the hosted catalog and
                your connected providers. Each hosted model has its own credit
                rate.
              </p>
              <Link className={`hbtn hbtn-text ${s.more}`} href="/models">
                Compare models →
              </Link>
            </article>
          </div>

          <p className={`small ${s.foot}`}>
            Prefer the browser?{" "}
            <a href="https://studio.rayucode.com">Try Rayu Studio</a>, then
            connect a CLI or VS Code session to it with <code>/web-bridge</code>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
