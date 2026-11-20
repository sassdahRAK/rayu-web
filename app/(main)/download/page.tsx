"use client";

import { useState } from "react";
import Link from "next/link";
import Glyph from "../_home/Glyph";
import s from "./download.module.css";
import { CodeXml, SquareTerminal, Sparkles } from "lucide-react";
import InstallVideoAnimation from "./InstallVideoAnimation";
import VSCodeVideoAnimation from "./VSCodeVideoAnimation";

/**
 * /download — Rayu Code installation page.
 *
 * Provides two primary ways to run Rayu:
 *  1. CLI: OS-tabbed one-liners (curl shell script for macOS/Linux, PowerShell for Windows).
 *     Accompanied by an interactive animated terminal video showing step-by-step installation,
 *     binary unpacking, PATH configuration, and first launch of the AI agent.
 *  2. VS Code extension: Visual Studio Marketplace one-click protocol link, web link,
 *     and `code --install-extension` terminal command. Accompanied by an interactive video
 *     demonstrating extension installation, activity bar activation, and in-editor AI pair programming.
 *
 * Layout:
 *  Organized as a 2-column side-by-side grid on desktop ("ម្ខាងម្នាក់") so developers can
 *  immediately view and compare both installation options without excessive scrolling.
 */

// Protocol link to immediately open the extension card in the user's local VS Code
const VSCODE_PROTOCOL_URL = "vscode:extension/RayuCode.rayucode";

// Public Visual Studio Marketplace listing
const VSCODE_MARKETPLACE_URL =
  "https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode";

// CLI command to install the extension directly from any terminal
const VSCODE_CLI_COMMAND = "code --install-extension RayuCode.rayucode";

// One-line install scripts per platform
const CLI_COMMANDS = {
  unix: "curl -fsSL https://rayucode.com/install | bash",
  windows: "irm https://rayucode.com/install.ps1 | iex",
  legacyUnix: "curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash",
} as const;

// Supported operating system keys
type Os = "macos" | "linux" | "windows";

// Configuration metadata for each supported OS tab
const OS_TABS: {
  id: Os;
  label: string;
  cmd: string;
  note: string;
  script: string;
}[] = [
  {
    id: "macos",
    label: "macOS",
    cmd: CLI_COMMANDS.unix,
    note: "Standalone Rust binary. Installs into ~/.local/bin, no sudo needed.",
    script: "/install.sh",
  },
  {
    id: "linux",
    label: "Linux",
    cmd: CLI_COMMANDS.unix,
    note: "Standalone Rust binary. Installs into ~/.local/bin, no sudo needed.",
    script: "/install.sh",
  },
  {
    id: "windows",
    label: "Windows",
    cmd: CLI_COMMANDS.windows,
    note: "Windows PowerShell 5.1 or PowerShell 7. Installs into %LOCALAPPDATA%\\rayu\\bin, no admin needed.",
    script: "/install.ps1",
  },
];

export default function DownloadPage() {
  // Selected OS state — shared and synchronized with the CLI video player
  const [os, setOs] = useState<Os>("macos");

  // Key of the command that was recently copied to clipboard
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  // Active OS metadata object
  const tab = OS_TABS.find((t) => t.id === os) ?? OS_TABS[0];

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
            The CLI runs in any terminal. The VS Code extension runs the same
            engine inside your editor. Install either one, or both.
          </p>
        </header>

        {/* ── Side-by-Side Installation Grid (CLI on Left, VS Code on Right) ── */}
        <div className={s.grid2}>
          {/* ── Section 1: Rayu CLI (macOS, Linux, Windows) ── */}
          <section className={s.block} aria-labelledby="dl-cli">
            <div className={s.blockHead}>
              <div className={s.blockTitle}>
                <span className={s.icon} aria-hidden="true">
                  <SquareTerminal size={20} strokeWidth={1.6} />
                </span>
                <div>
                  <h2 className="t-md" id="dl-cli">
                    Rayu CLI
                  </h2>
                  <p>rayu · macOS, Linux, Windows</p>
                </div>
              </div>

              {/* Operating System Tab Switcher */}
              <div className={s.seg} role="tablist" aria-label="Operating system">
                {OS_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    id={`os-${t.id}`}
                    aria-selected={os === t.id}
                    aria-controls="os-panel"
                    onClick={() => {
                      setOs(t.id);
                      setCopiedKey(null);
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div id="os-panel" role="tabpanel" aria-labelledby={`os-${tab.id}`}>
              {/* Command Copy Box */}
              {cmd(tab.cmd, "cli", "Copy install command")}

              <div className={s.meta}>
                <span className="small">
                  <span className={s.dotOk} aria-hidden="true" />
                  {tab.note}
                </span>
                <a className="small" href={tab.script}>
                  Read the script first
                </a>
              </div>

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
                    Demo for {tab.label}
                  </span>
                </div>
                <InstallVideoAnimation os={os} onSelectOs={setOs} />
              </div>
            </div>

            <p className={`small ${s.cardFooterNote}`}>
              Then open a new terminal and run <code>rayu</code>. Upgrading from
              the older Node CLI? Running <code>rayu update</code> or the script
              above installs RayuCode v3, renames the previous binary to{" "}
              <code>rayu-legacy</code>, and asks if you want to remove it. Need
              the legacy Node v2 installer?{" "}
              <a href="/install-rayu-legacy.sh" style={{ textDecoration: "underline" }}>
                install-rayu-legacy.sh
              </a>{" "}
              /{" "}
              <a href="/install-rayu-legacy.ps1" style={{ textDecoration: "underline" }}>
                install-rayu-legacy.ps1
              </a>
              .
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
                Or add your own keys with <code>/connect</code>.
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
