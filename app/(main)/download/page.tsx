"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  ChevronRight,
  CodeXml,
  Copy,
  ExternalLink,
  Globe,
  History,
  Monitor,
  Sparkles,
  SquareTerminal,
} from "lucide-react";
import Glyph from "../_home/Glyph";
import GuidedTerminal from "./GuidedTerminal";
import InstallVideoAnimation from "./InstallVideoAnimation";
import VSCodeVideoAnimation from "./VSCodeVideoAnimation";
import s from "./download.module.css";
import {
  CLI_CHANNEL_META,
  resolveInitialCliChannel,
  type CliChannel,
  type CliChannelMeta,
} from "@/lib/cliInstallers";
import {
  INSTALL_OS_LABEL,
  INSTALL_OS_ORDER,
  type InstallOs,
} from "@/lib/installOs";
import {
  PRODUCTS,
  installCommandFor,
  promptFor,
  shellLabel,
  type ProductId,
} from "@/lib/installProducts";
import { useInstallOs } from "@/lib/useInstallOs";

/**
 * /download, one product at a time.
 *
 * A rail picks the surface, the card on the right shows exactly one install
 * command for the visitor's OS, and the Install button copies that command and
 * opens a dialog explaining what to type in a real terminal. The page never
 * claims to install anything itself: browsers cannot run local commands.
 *
 * Commands are never written here: they come from `lib/installProducts.ts`,
 * which delegates to `lib/cliInstallers.ts` and `lib/desktopInstallers.ts`.
 */

/** Rail order: the CLI is the recommended surface, so it leads. */
const RAIL_ORDER: ProductId[] = ["cli", "desktop", "vscode", "studio"];

/** Rail labels, short enough to stay on one line on narrow screens. */
const RAIL_LABEL: Record<ProductId, string> = {
  cli: "CLI / Terminal",
  desktop: "Desktop App",
  vscode: "VS Code extension",
  studio: "Website",
};

/** Mono sub-line under the card title. */
const CARD_SUB: Record<ProductId, string> = {
  cli: "Install via CLI / Terminal",
  desktop: "Install via CLI / Terminal",
  vscode: "Install from the Marketplace or a terminal",
  studio: "Runs in your browser, nothing to install",
};

/** Roving-tabindex keyboard handling shared by every list on the page. */
function handleTabKeyDown<T extends string>(
  e: KeyboardEvent<HTMLElement>,
  items: readonly T[],
  current: T,
  onSelect: (next: T) => void,
  idPrefix: string,
) {
  const idx = items.indexOf(current);
  let nextIdx = -1;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") {
    nextIdx = (idx + 1) % items.length;
  } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    nextIdx = (idx - 1 + items.length) % items.length;
  } else if (e.key === "Home") {
    nextIdx = 0;
  } else if (e.key === "End") {
    nextIdx = items.length - 1;
  }
  if (nextIdx === -1) return;
  e.preventDefault();
  const next = items[nextIdx];
  onSelect(next);
  document.getElementById(`${idPrefix}${next}`)?.focus();
}

/** Icon per product, kept outside the page so the rail stays declarative. */
function ProductGlyph({ id, size = 20 }: { id: ProductId; size?: number }) {
  switch (id) {
    case "desktop":
      return <Monitor size={size} strokeWidth={1.6} aria-hidden="true" />;
    case "cli":
      return <SquareTerminal size={size} strokeWidth={1.6} aria-hidden="true" />;
    case "vscode":
      return <CodeXml size={size} strokeWidth={1.6} aria-hidden="true" />;
    case "studio":
      return <Globe size={size} strokeWidth={1.6} aria-hidden="true" />;
  }
}

/**
 * Gradient id for the macOS mark.
 *
 * The picker renders this mark once per page, so a module-level id is unique
 * enough and lets `OsIcon` stay a plain stateless switch (no `useId` hook).
 */
const MACOS_GRADIENT_ID = "rayu-os-macos-bands";

/**
 * Inline OS marks for the picker, each in its own brand colors at 18px.
 *
 * Decorative, so every SVG is aria-hidden: the button carries the accessible
 * name. The marks use explicit fills instead of `currentColor` so the pressed
 * state never recolors them.
 */
function OsIcon({ id }: { id: InstallOs }) {
  switch (id) {
    case "windows":
      return (
        <svg width={18} height={18} viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#0078D4" d="M3 5.5 11 4.4v7.1H3z" />
          <path fill="#0078D4" d="M12 4.25 21 3v8.5h-9z" />
          <path fill="#0078D4" d="M3 12.6h8v7.1L3 18.6z" />
          <path fill="#0078D4" d="M12 12.6h9V21l-9-1.25z" />
        </svg>
      );
    case "linux":
      return (
        <svg width={18} height={18} viewBox="0 0 24 24" aria-hidden="true">
          {/* Tux body, then the yellow beak and feet, then white eyes. */}
          <path
            fill="#1c1c1c"
            d="M12 2.4a3 3 0 0 0-3 3c0 .8.2 1.4.5 2-1.3 1.8-2.7 4-3.1 6-.3 1.5 0 2.6.9 3.3-.8.5-1.3 1.2-1.3 1.9 0 1.4 2.3 2.4 5 2.4h2c2.7 0 5-1 5-2.4 0-.7-.5-1.4-1.3-1.9.9-.7 1.2-1.8.9-3.3-.4-2-1.8-4.2-3.1-6 .3-.6.5-1.2.5-2a3 3 0 0 0-3-3Z"
          />
          <path fill="#F5C518" d="M9.3 6.3 7.6 6.9l1.7.7z" />
          <ellipse cx="8.7" cy="21.1" rx="1.6" ry="0.85" fill="#F5C518" />
          <ellipse cx="15.3" cy="21.1" rx="1.6" ry="0.85" fill="#F5C518" />
          <circle cx="10.6" cy="5.6" r="0.55" fill="#fff" />
          <circle cx="13.4" cy="5.6" r="0.55" fill="#fff" />
        </svg>
      );
    case "macos":
      return (
        <svg width={18} height={18} viewBox="0 0 24 24" aria-hidden="true">
          {/* Vertical rainbow banding, the classic colorful Apple mark. */}
          <defs>
            <linearGradient id={MACOS_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#61bb46" />
              <stop offset="20%" stopColor="#fdb827" />
              <stop offset="40%" stopColor="#f5821f" />
              <stop offset="60%" stopColor="#e03a3e" />
              <stop offset="80%" stopColor="#963d97" />
              <stop offset="100%" stopColor="#009ddc" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${MACOS_GRADIENT_ID})`}
            d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.21 3.09 3.79 3.04 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09Zm3.38-3.07c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.81-3.53 1.82-.78.9-1.45 2.34-1.27 3.71 1.34.11 2.72-.69 3.56-1.7Z"
          />
        </svg>
      );
  }
}

/** Short OS tag shown next to the icon inside the picker. */
const OS_SHORT: Record<InstallOs, string> = {
  macos: "mac",
  linux: "Linux",
  windows: "win",
};

/** "v3 · Rust" -> "v3"; "Legacy · Node v2" -> "Legacy". */
function channelName(meta: CliChannelMeta): string {
  return meta.shortLabel.split("·")[0].trim();
}

/** Last-resort clipboard write for insecure contexts (plain http, older Safari). */
function fallbackCopy(text: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    // execCommand can throw when the document is not focused; the copy simply fails.
    return false;
  }
}

export default function DownloadPage() {
  const { os, setOs } = useInstallOs();

  // Desktop leads: it is the least technical surface to install.
  const [product, setProduct] = useState<ProductId>("desktop");
  const [channel, setChannel] = useState<CliChannel>("v3");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalCopied, setTerminalCopied] = useState(false);

  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Commands need a concrete OS before detection lands; macOS is the documented
  // fallback and matches what the server renders (no hydration mismatch).
  const currentOs: InstallOs = os === "unknown" ? "macos" : os;
  const prompt = promptFor(currentOs);

  const active = PRODUCTS[product];
  const command = installCommandFor(product, currentOs, channel);
  const installKey = `install-${product}-${currentOs}-${channel}`;

  // Deep links: #desktop / #cli / #vscode / #studio, plus the legacy aliases
  // (#legacy, ?version=legacy) that open the CLI on the legacy channel.
  useEffect(() => {
    const apply = () => {
      const hash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
      if ((RAIL_ORDER as readonly string[]).includes(hash)) {
        setProduct(hash as ProductId);
        setCopiedKey(null);
      }
      if (resolveInitialCliChannel(window.location.hash, window.location.search) === "legacy") {
        setProduct("cli");
        setChannel("legacy");
      }
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    [],
  );

  /** Copy helper: resolves to whether the command actually reached the clipboard. */
  const copy = useCallback(async (text: string, key: string): Promise<boolean> => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      // Permission denied or insecure context: fall through to the textarea trick.
      ok = false;
    }
    if (!ok) ok = fallbackCopy(text);
    if (!ok) return false;

    if (copyTimer.current) clearTimeout(copyTimer.current);
    setCopiedKey(key);
    copyTimer.current = setTimeout(() => setCopiedKey(null), 2200);
    return true;
  }, []);

  const goToProduct = useCallback((next: ProductId) => {
    setProduct(next);
    setCopiedKey(null);
    setTerminalOpen(false);
    try {
      window.history.replaceState(null, "", `${window.location.pathname}#${next}`);
    } catch {
      // replaceState is blocked in some embedded webviews; the rail still changes.
    }
  }, []);

  function selectOs(next: InstallOs) {
    setOs(next);
    setCopiedKey(null);
    setTerminalOpen(false);
  }

  function selectChannel(next: CliChannel) {
    setChannel(next);
    setCopiedKey(null);
    setTerminalOpen(false);
  }

  /** Copy the visible command, then explain what to do with it. */
  function startInstall() {
    // Studio's command runs inside an existing CLI/VS Code session, so there is
    // no installer to walk through: just copy it.
    if (product === "studio") {
      void copy(command, installKey);
      return;
    }
    void copy(command, installKey).then((ok) => {
      setTerminalOpen(true);
      setTerminalCopied(ok);
    });
  }

  /** Terminal command row with its own Copy button and prompt character. */
  const cmdBox = (text: string, key: string, label: string, p = prompt) => (
    <span className="cmd">
      <span>
        <span className="p">{p.trimEnd()}</span>{" "}
        <code>{text}</code>
      </span>
      <button
        className="copy"
        type="button"
        data-on={copiedKey === key}
        onClick={() => void copy(text, key)}
        aria-label={label}
      >
        {copiedKey === key ? "Copied" : "Copy"}
      </button>
    </span>
  );

  function renderDesktop() {
    const p = PRODUCTS.desktop;
    const opt = p.byOs[currentOs];
    return (
      <>
        <p className={s.note}>
          {opt.note}{" "}
          <a className={s.inlineLink} href={opt.scriptPath}>
            Read {opt.scriptLabel} first
          </a>
        </p>

        <div className={s.actions}>
          <a
            className="hbtn hbtn-white"
            href={p.releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            All installers on GitHub Releases <Glyph />
          </a>
        </div>

        <details className={s.details}>
          <summary>Uninstall</summary>
          <div className={s.detailsBody}>
            {currentOs === "windows" ? (
              <code>{opt.uninstallCmd}</code>
            ) : (
              cmdBox(
                opt.uninstallCmd,
                `desktop-uninstall-${opt.os}`,
                `Copy the RayuCode Desktop ${opt.label} uninstall command`,
              )
            )}
          </div>
        </details>
      </>
    );
  }

  function renderCli() {
    const p = PRODUCTS.cli;
    const entry = p.channels[channel];
    const opt = entry.options[currentOs];
    const legacy = channel === "legacy";

    return (
      <>
        {legacy && (
          <div className={s.legacyBanner} role="note">
            <div className={s.legacyBannerTop}>
              <span className={s.legacyBannerTitle}>
                <History size={14} aria-hidden="true" />
                {entry.meta.label}
              </span>
              <button
                type="button"
                className={s.legacySwitchBtn}
                onClick={() => selectChannel("v3")}
              >
                Switch to v3 (Rust) →
              </button>
            </div>
            <p>{entry.meta.summary}</p>
          </div>
        )}

        <p className={s.note}>
          {opt.note}{" "}
          <a className={s.inlineLink} href={opt.scriptPath}>
            Read {opt.scriptLabel} first
          </a>
        </p>

        <details className={s.details}>
          <summary>Update &amp; uninstall</summary>
          <div className={s.detailsBody}>
            {legacy ? (
              <div>
                <span className={s.detailsLabel}>
                  Alternative: install legacy via npm (Node ≥ 18)
                </span>
                {cmdBox(
                  entry.meta.npmFallbackCmd ?? "",
                  "legacy-npm",
                  "Copy the legacy npm install command",
                )}
              </div>
            ) : (
              <div>
                <span className={s.detailsLabel}>Update to the latest v3 release</span>
                {cmdBox(
                  "rayu update",
                  "cli-update",
                  "Copy the Rayu CLI update command",
                )}
              </div>
            )}
            <div>
              <span className={s.detailsLabel}>
                Uninstall ({opt.label}), then remove {opt.installDir} if you want
                your data gone too
              </span>
              {cmdBox(
                opt.uninstallCmd,
                `uninstall-${channel}-${opt.os}`,
                `Copy the ${entry.meta.label} ${opt.label} uninstall command`,
              )}
            </div>
          </div>
        </details>

        <p className={`small ${s.cardFooterNote}`}>
          Then open a new terminal and run <code>rayu</code>.{" "}
          {legacy ? (
            <button
              type="button"
              className={s.legacySwitchBtn}
              onClick={() => selectChannel("v3")}
            >
              Switch to v3 (Rust) →
            </button>
          ) : (
            <button
              type="button"
              className={s.legacySwitchBtn}
              onClick={() => selectChannel("legacy")}
            >
              Need the legacy Node v2 installer?
            </button>
          )}
        </p>
      </>
    );
  }

  function renderVscode() {
    const p = PRODUCTS.vscode;
    return (
      <>
        <div className={s.actions}>
          <a className="hbtn hbtn-primary" href={p.protocolUrl}>
            Install in VS Code <Glyph />
          </a>
          <a
            className="hbtn hbtn-white"
            href={p.marketplaceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on Marketplace <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>

        <p className={`small ${s.orLine}`}>
          Or run the command above in {INSTALL_OS_LABEL[currentOs]} (
          {shellLabel(currentOs)}). Full walkthrough in the{" "}
          <Link className={s.inlineLink} href={p.docsPath}>
            extension guide
          </Link>
          .
        </p>
      </>
    );
  }

  function renderStudio() {
    const p = PRODUCTS.studio;
    return (
      <>
        <div className={s.actions}>
          <a
            className="hbtn hbtn-primary"
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open Rayu Studio <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>

        <ul className={s.facts}>
          {p.facts.map((fact) => (
            <li key={fact} className="tag">
              {fact}
            </li>
          ))}
        </ul>
      </>
    );
  }

  /** Small caption on the right of the walkthrough heading. */
  function demoCaption(): string {
    switch (product) {
      case "desktop":
        return `${INSTALL_OS_LABEL[currentOs]} · v${PRODUCTS.desktop.version}`;
      case "cli":
        return `${PRODUCTS.cli.channels[channel].meta.shortLabel} · ${INSTALL_OS_LABEL[currentOs]}`;
      case "vscode":
        return "Marketplace and in-editor demo";
      case "studio":
        return "Browser, no install";
    }
  }

  return (
    <main className={s.page}>
      <div className="c">
        {/* Everything from "choose a surface" to the install card. One box so
           the phone rail can be sticky for exactly this span and stop before the
           walkthrough. `display: contents` on wider screens, so it is invisible
           to layout there. */}
        <div className={s.top}>
          {/* ── Compact head ────────────────────────────────────────── */}
          <div className={s.pageHead}>
            <span className="label">
              <Glyph />
              Install
            </span>
            <h1 className="d-sm">Install Rayu</h1>
            <p className="small">
              Pick a surface, copy one command, and it installs on macOS, Linux or
              Windows.
            </p>
          </div>

          {/* ── Rail + install card ─────────────────────────────────── */}
          <div className={s.installer}>
            <nav
              className={s.rail}
              role="tablist"
              aria-orientation="vertical"
              aria-label="Rayu products"
            >
              {RAIL_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`product-tab-${id}`}
                  aria-selected={product === id}
                  aria-controls="install-panel"
                  /* The label text is hidden on the horizontal rail, and the
                     panel is `aria-labelledby` this tab, so the button has to
                     carry the name itself or the tab would announce nothing. */
                  aria-label={RAIL_LABEL[id]}
                  tabIndex={product === id ? 0 : -1}
                  className={s.railItem}
                  onKeyDown={(e) =>
                    handleTabKeyDown(e, RAIL_ORDER, product, goToProduct, "product-tab-")
                  }
                  onClick={() => goToProduct(id)}
                >
                  <span className={s.railIcon} aria-hidden="true">
                    <ProductGlyph id={id} size={18} />
                  </span>
                  <span className={s.railLabel}>{RAIL_LABEL[id]}</span>
                  <span className={s.railChevron} aria-hidden="true">
                    <ChevronRight size={15} />
                  </span>
                </button>
              ))}
            </nav>

            <section
              key={product}
              id="install-panel"
              className={s.card}
              role="tabpanel"
              aria-labelledby={`product-tab-${product}`}
            >
              <div className={s.cardHead}>
                <span className={s.cardIcon} aria-hidden="true">
                  <ProductGlyph id={product} size={22} />
                </span>
                <div className={s.cardTitles}>
                  <h2>{active.name}</h2>
                  <p className={s.cardSub}>{CARD_SUB[product]}</p>
                </div>

                <div className={s.cardControls}>
                  {product === "cli" ? (
                    <label className={s.versionControl}>
                      <span className="sr-only">Version</span>
                      <select
                        className={s.versionSelect}
                        value={channel}
                        onChange={(e) => selectChannel(e.target.value as CliChannel)}
                      >
                        {(["v3", "legacy"] as const).map((ch) => (
                          <option key={ch} value={ch}>
                            {channelName(CLI_CHANNEL_META[ch])} ·{" "}
                            {CLI_CHANNEL_META[ch].version}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <span className={s.versionChip}>
                      {product === "desktop"
                        ? PRODUCTS.desktop.version
                        : product === "vscode"
                          ? "Marketplace"
                          : "Browser"}
                    </span>
                  )}

                  <div className={s.osPicker} role="group" aria-label="Operating system">
                    {INSTALL_OS_ORDER.map((osId) => (
                      <button
                        key={osId}
                        type="button"
                        aria-pressed={currentOs === osId}
                        aria-label={INSTALL_OS_LABEL[osId]}
                        title={INSTALL_OS_LABEL[osId]}
                        onClick={() => selectOs(osId)}
                      >
                        <span className={s.osIcon}>
                          <OsIcon id={osId} />
                        </span>
                        <span className={s.osLabel}>{OS_SHORT[osId]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={s.cmdBar}>
                <button
                  type="button"
                  className={s.installBtn}
                  data-copied={copiedKey === installKey}
                  onClick={startInstall}
                >
                  {copiedKey === installKey
                    ? "Copied"
                    : product === "studio"
                      ? "Copy"
                      : "Install"}
                </button>
                <code className={s.cmdText}>{command}</code>
                <button
                  type="button"
                  className={s.cmdCopyBtn}
                  aria-label={`Copy the ${RAIL_LABEL[product]} command`}
                  onClick={() => void copy(command, installKey)}
                >
                  <Copy size={15} aria-hidden="true" />
                </button>
              </div>

              <p className={s.cmdHint} aria-live="polite">
                {product === "studio"
                  ? "Copies the command to run inside a CLI or VS Code session."
                  : "Copies the command and shows exactly what to press."}
                <span className="sr-only">
                  {copiedKey === installKey ? `${active.name} command copied.` : ""}
                </span>
              </p>

              {product === "desktop" && renderDesktop()}
              {product === "cli" && renderCli()}
              {product === "vscode" && renderVscode()}
              {product === "studio" && renderStudio()}
            </section>
          </div>
        </div>

        {/* ── Walkthrough ─────────────────────────────────────────── */}
        <section className={s.demo} aria-label="Install walkthrough">
          <div className={s.demoHead}>
            <span className={s.demoTitle}>
              <Sparkles size={14} aria-hidden="true" />
              Interactive walkthrough
            </span>
            <span className="small">{demoCaption()}</span>
          </div>
          {product === "vscode" && <VSCodeVideoAnimation />}
          {product === "desktop" && (
            <InstallVideoAnimation os={currentOs} channel="v3" onSelectOs={setOs} />
          )}
          {product === "cli" && (
            <InstallVideoAnimation
              os={currentOs}
              channel={channel}
              onSelectOs={setOs}
            />
          )}
          {product === "studio" && (
            <p className={s.demoCard}>
              Rayu Studio runs in the browser. Connect a running CLI or VS Code
              session with <code>/web-bridge</code>.
            </p>
          )}
        </section>

        {/* ── What's next ─────────────────────────────────────────── */}
        <section className="sec" aria-labelledby="next-title">
          <div className="sec-head">
            <span className="label">
              <Glyph kind="ring" />
              What&rsquo;s next
            </span>
            <h2 className="d-lg" id="next-title">
              Sign in, pick a model, <em className="s">start</em>.
            </h2>
          </div>

          <div className={s.next}>
            <article className={s.step}>
              <div className={s.stage}>
                <div className={s.mini} aria-hidden="true">
                  <div className={s.mh}>
                    <i />
                    <i />
                    <i />
                    <span>{shellLabel(currentOs)}</span>
                  </div>
                  <div className={s.mb}>
                    <span className={s.g}>{prompt.trimEnd()}</span> rayu --version{"\n"}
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
              <Link className={`hbtn hbtn-text ${s.more}`} href="/docs/01-installation">
                Installation guide →
              </Link>
            </article>

            <article className={s.step}>
              <div className={s.stage}>
                <div className={s.mini} aria-hidden="true">
                  <div className={s.mh}>
                    <i />
                    <i />
                    <i />
                    <span>rayucode.com/cli-login</span>
                  </div>
                  <div className={s.mb}>Signed in to Rayu as{"\n"}you@example.com.</div>
                </div>
              </div>
              <div className={s.num}>02</div>
              <h3>Sign in</h3>
              <p>
                Run <code>rayu</code> and choose Sign in. Your browser opens, you
                approve with Google, and the terminal finishes on its own. Or set{" "}
                <code>RAYU_API_KEY</code> in your environment.
              </p>
              <Link className={`hbtn hbtn-text ${s.more}`} href="/docs/02-quickstart">
                Quickstart →
              </Link>
            </article>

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
                Run <code>/model</code> to choose from the hosted catalog and your
                connected providers. Each hosted model has its own credit rate.
              </p>
              <Link className={`hbtn hbtn-text ${s.more}`} href="/models">
                Compare models →
              </Link>
            </article>
          </div>

          <p className={`small ${s.foot}`}>
            Prefer the browser?{" "}
            <a className={s.inlineLink} href={PRODUCTS.studio.url}>
              Try Rayu Studio
            </a>
            , then connect a CLI or VS Code session to it with{" "}
            <code>/web-bridge</code>.
          </p>
        </section>
      </div>

      <GuidedTerminal
        open={terminalOpen}
        onClose={() => setTerminalOpen(false)}
        command={command}
        os={currentOs}
        productName={active.name}
        copied={terminalCopied}
      />
    </main>
  );
}
