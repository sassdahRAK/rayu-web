"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  CodeXml,
  ExternalLink,
  Globe,
  History,
  Monitor,
  Sparkles,
  SquareTerminal,
} from "lucide-react";
import Glyph from "../_home/Glyph";
import InstallVideoAnimation from "./InstallVideoAnimation";
import VSCodeVideoAnimation from "./VSCodeVideoAnimation";
import s from "./download.module.css";
import {
  resolveInitialCliChannel,
  type CliChannel,
} from "@/lib/cliInstallers";
import {
  INSTALL_OS_LABEL,
  INSTALL_OS_ORDER,
  type InstallOs,
} from "@/lib/installOs";
import {
  PRODUCTS,
  PRODUCT_ORDER,
  installCommandFor,
  promptFor,
  shellLabel,
  type ProductId,
} from "@/lib/installProducts";
import { useInstallOs } from "@/lib/useInstallOs";

/**
 * /download — every Rayu surface on one page.
 *
 * Desktop app, CLI (v3 Rust and legacy v2 Node) and the VS Code extension all
 * ship an OS-specific install command, so the page detects the visitor's OS and
 * pre-selects that tab. The manual switcher always wins and is remembered in
 * localStorage (`lib/useInstallOs.ts`). Studio needs no install at all and is
 * shown as its own surface.
 *
 * Commands are never written here: they come from `lib/installProducts.ts`,
 * which delegates to `lib/cliInstallers.ts` and `lib/desktopInstallers.ts`.
 */

/** Roving-tabindex keyboard handling shared by every tablist on the page. */
function handleTabKeyDown<T extends string>(
  e: KeyboardEvent<HTMLElement>,
  items: readonly T[],
  current: T,
  onSelect: (next: T) => void,
  idPrefix: string,
) {
  const idx = items.indexOf(current);
  let nextIdx = -1;
  if (e.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
  else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + items.length) % items.length;
  else if (e.key === "Home") nextIdx = 0;
  else if (e.key === "End") nextIdx = items.length - 1;
  if (nextIdx === -1) return;
  e.preventDefault();
  const next = items[nextIdx];
  onSelect(next);
  document.getElementById(`${idPrefix}${next}`)?.focus();
}

/** Icon per product, kept outside the page so the switcher stays declarative. */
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
  const { os, detected, userPinned, setOs } = useInstallOs();

  // Product panel shown. CLI opens first: it is the recommended surface and it
  // demonstrates the OS detection the visitor came for.
  const [product, setProduct] = useState<ProductId>("cli");
  const [channel, setChannel] = useState<CliChannel>("v3");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const panelRef = useRef<HTMLElement | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Commands need a concrete OS before detection lands; macOS is the documented
  // fallback and matches what the server renders (no hydration mismatch).
  const currentOs: InstallOs = os === "unknown" ? "macos" : os;
  const prompt = promptFor(currentOs);

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Deep links: #desktop / #cli / #vscode / #studio, plus the legacy aliases
  // (#legacy, ?version=legacy) that open the CLI on the legacy channel.
  useEffect(() => {
    const apply = () => {
      const hash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
      if ((PRODUCT_ORDER as readonly string[]).includes(hash)) {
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

  const copy = useCallback(async (text: string, key: string) => {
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
    if (!ok) return;

    if (copyTimer.current) clearTimeout(copyTimer.current);
    setCopiedKey(key);
    copyTimer.current = setTimeout(() => setCopiedKey(null), 2200);
  }, []);

  const revealPanel = useCallback(() => {
    // Wait for the panel to re-render (product switch changes its height) before
    // measuring where to scroll.
    requestAnimationFrame(() => {
      const el = panelRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
  }, []);

  const goToProduct = useCallback(
    (next: ProductId) => {
      setProduct(next);
      setCopiedKey(null);
      try {
        window.history.replaceState(null, "", `${window.location.pathname}#${next}`);
      } catch {
        // replaceState is blocked in some embedded webviews; the tab still changes.
      }
      revealPanel();
    },
    [revealPanel],
  );

  function selectOs(next: InstallOs) {
    setOs(next);
    setCopiedKey(null);
  }

  function selectChannel(next: CliChannel) {
    setChannel(next);
    setCopiedKey(null);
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

  /** OS segmented control, reused by the detection card and every OS product. */
  function osSeg(scope: string, label: string, panelId?: string) {
    return (
      <div className={s.seg} role="tablist" aria-label={label}>
        {INSTALL_OS_ORDER.map((osId) => (
          <button
            key={osId}
            type="button"
            role="tab"
            id={`${scope}-os-${osId}`}
            aria-selected={currentOs === osId}
            aria-controls={panelId}
            tabIndex={currentOs === osId ? 0 : -1}
            onKeyDown={(e) =>
              handleTabKeyDown(e, INSTALL_OS_ORDER, currentOs, selectOs, `${scope}-os-`)
            }
            onClick={() => selectOs(osId)}
          >
            {INSTALL_OS_LABEL[osId]}
          </button>
        ))}
      </div>
    );
  }

  function renderDesktop() {
    const p = PRODUCTS.desktop;
    const opt = p.byOs[currentOs];
    return (
      <>
        <p className={s.blockBody}>{p.blurb}</p>

        <div className={s.controls}>
          <div className={s.controlGroup}>
            <span className={s.controlLabel}>Platform</span>
            {osSeg("desktop", "Desktop operating system", "desktop-cmd")}
          </div>
        </div>

        <div id="desktop-cmd" role="tabpanel" aria-labelledby={`desktop-os-${currentOs}`}>
          {cmdBox(
            opt.cmd,
            `desktop-${opt.os}`,
            `Copy RayuCode Desktop ${opt.label} install command`,
          )}

          <div className={s.meta}>
            <span className="small">
              <span className={s.dotOk} aria-hidden="true" />
              {opt.note}
            </span>
            <a className="small" href={opt.scriptPath}>
              Read {opt.scriptLabel} first
            </a>
          </div>
        </div>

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

        <p className={`small ${s.extras}`}>
          <span className={s.extrasKey}>{opt.label} packages</span> {opt.formats}.{" "}
          <span className={s.extrasKey}>Uninstall</span>{" "}
          {currentOs === "windows" ? (
            opt.uninstallCmd
          ) : (
            <code>{opt.uninstallCmd}</code>
          )}
        </p>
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
        <p className={s.blockBody}>{p.blurb}</p>

        <div className={s.controls}>
          <div className={s.controlGroup}>
            <span className={s.controlLabel}>Platform</span>
            {osSeg("cli", "CLI operating system", "cli-cmd")}
          </div>
          <div className={s.controlGroup}>
            <span className={s.controlLabel}>Version</span>
            <div className={s.channelSeg} role="tablist" aria-label="CLI version">
              {(["v3", "legacy"] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  role="tab"
                  id={`cli-channel-${ch}`}
                  aria-selected={channel === ch}
                  aria-controls="cli-cmd"
                  tabIndex={channel === ch ? 0 : -1}
                  onKeyDown={(e) =>
                    handleTabKeyDown(
                      e,
                      ["v3", "legacy"] as const,
                      channel,
                      selectChannel,
                      "cli-channel-",
                    )
                  }
                  onClick={() => selectChannel(ch)}
                >
                  <span>{p.channels[ch].meta.shortLabel}</span>
                  <span
                    className={
                      ch === "legacy"
                        ? `${s.channelPill} ${s.channelPillLegacy}`
                        : s.channelPill
                    }
                  >
                    {p.channels[ch].meta.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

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

        <div id="cli-cmd" role="tabpanel" aria-labelledby={`cli-os-${currentOs}`}>
          {cmdBox(
            opt.cmd,
            `cli-${channel}-${opt.os}`,
            `Copy ${entry.meta.label} ${opt.label} install command`,
          )}

          <div className={s.meta}>
            <span className="small">
              <span className={s.dotOk} aria-hidden="true" />
              {opt.note}
            </span>
            <a className="small" href={opt.scriptPath}>
              Read {opt.scriptLabel} first
            </a>
          </div>

          {legacy ? (
            <details className={s.legacyDetails}>
              <summary>Legacy npm install &amp; uninstall options</summary>
              <div className={s.legacyDetailsBody}>
                <div>
                  <span className={s.legacySubLabel}>
                    Alternative: install legacy via npm (Node &ge; 18)
                  </span>
                  {cmdBox(
                    entry.meta.npmFallbackCmd ?? "",
                    "legacy-npm",
                    "Copy legacy npm install command",
                  )}
                </div>
                <div>
                  <span className={s.legacySubLabel}>
                    Uninstall legacy / rayu-legacy ({opt.label})
                  </span>
                  {cmdBox(
                    opt.uninstallCmd,
                    `legacy-uninstall-${opt.os}`,
                    `Copy legacy ${opt.label} uninstall command`,
                  )}
                </div>
              </div>
            </details>
          ) : (
            <details className={s.legacyDetails}>
              <summary>Update &amp; uninstall</summary>
              <div className={s.legacyDetailsBody}>
                <div>
                  <span className={s.legacySubLabel}>
                    Update to the latest v3 release
                  </span>
                  {cmdBox(
                    "rayu update",
                    "cli-update",
                    "Copy the Rayu CLI update command",
                  )}
                </div>
                <div>
                  <span className={s.legacySubLabel}>
                    Uninstall ({opt.label}) — installed binaries only, your data
                    stays in ~/.rayu
                  </span>
                  {cmdBox(
                    opt.uninstallCmd,
                    `uninstall-${opt.os}`,
                    `Copy Rayu CLI ${opt.label} uninstall command`,
                  )}
                </div>
              </div>
            </details>
          )}
        </div>

        <div className={s.walk}>
          <div className={s.walkHead}>
            <span className={s.walkTitle}>
              <Sparkles size={14} aria-hidden="true" />
              Interactive terminal walkthrough
            </span>
            <span className="small">
              {entry.meta.shortLabel} · {opt.label}
            </span>
          </div>
          <InstallVideoAnimation os={currentOs} channel={channel} onSelectOs={setOs} />
        </div>

        <p className={`small ${s.cardFooterNote}`}>
          {legacy ? (
            <>
              Then open a new terminal and run <code>rayu</code>. Direct legacy
              scripts:{" "}
              <a className={s.inlineLink} href="/install-rayu-legacy.sh">
                install-rayu-legacy.sh
              </a>{" "}
              (macOS/Linux) ·{" "}
              <a className={s.inlineLink} href="/install-rayu-legacy.ps1">
                install-rayu-legacy.ps1
              </a>{" "}
              (Windows).{" "}
              <button
                type="button"
                className={s.legacySwitchBtn}
                onClick={() => selectChannel("v3")}
              >
                Switch to v3 (Rust) →
              </button>
            </>
          ) : (
            <>
              Then open a new terminal and run <code>rayu</code>. Already using the
              older Node CLI? <code>rayu update</code> upgrades to v3, renames the
              old binary to <code>rayu-legacy</code>, and asks whether to remove
              it.{" "}
              <button
                type="button"
                className={s.legacySwitchBtn}
                onClick={() => selectChannel("legacy")}
              >
                Need the legacy Node v2 installer?
              </button>
            </>
          )}
        </p>
      </>
    );
  }

  function renderVscode() {
    const p = PRODUCTS.vscode;
    return (
      <>
        <p className={s.blockBody}>{p.blurb}</p>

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
          Opens VS Code with the install prompt ready. Or from a terminal in{" "}
          {INSTALL_OS_LABEL[currentOs]} ({shellLabel(currentOs)}):
        </p>

        {cmdBox(p.installCommand, "vscode-cli", "Copy VS Code install command")}

        <div className={s.walk}>
          <div className={s.walkHead}>
            <span className={s.walkTitle}>
              <Sparkles size={14} aria-hidden="true" />
              Interactive VS Code walkthrough
            </span>
            <span className="small">Marketplace &amp; in-editor demo</span>
          </div>
          <VSCodeVideoAnimation />
        </div>

        <p className={`small ${s.cardFooterNote}`}>
          The extension signs in separately from the CLI. See the{" "}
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
        <p className={`t-md ${s.studioLead}`}>
          Runs in your browser. Nothing to install.
        </p>
        <p className={s.blockBody}>{p.blurb}</p>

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

        <p className={`small ${s.orLine}`}>
          Then, inside a Rayu session you already have running:
        </p>

        {cmdBox(
          p.webBridgeCommand,
          "studio-bridge",
          "Copy the /web-bridge command",
          "› ",
        )}

        <p className={`small ${s.bridgeNote}`}>
          Run this inside a CLI or VS Code session to connect it to Studio.
        </p>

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

  const active = PRODUCTS[product];
  const detectText = userPinned
    ? `Install target: ${INSTALL_OS_LABEL[currentOs]}`
    : detected
      ? `Detected: ${INSTALL_OS_LABEL[detected]}`
      : hydrated
        ? "We couldn't detect your OS — pick one."
        : "Detecting your OS…";

  return (
    <main className={s.page}>
      <div className="c">
        {/* ── Hero + detected-OS card ─────────────────────────────── */}
        <header className={s.hero}>
          <div className={s.heroCopy}>
            <span className="label">
              <Glyph />
              Install
            </span>
            <h1 className="d-lg">
              Every Rayu surface, <em className="s">one</em> install away.
            </h1>
            <p className="lead">
              The desktop app, the CLI and the VS Code extension on macOS, Linux
              and Windows, plus Rayu Studio in the browser. Pick a surface below:
              the commands follow the OS you are on.
            </p>
          </div>

          <aside className={s.detect} aria-label="Install target">
            <div className={s.detectTop}>
              <span className={s.detectIcon} aria-hidden="true">
                <Monitor size={16} strokeWidth={1.6} />
              </span>
              <span className={s.detectLabel}>Your OS</span>
            </div>
            <p className={s.detectText} aria-live="polite">
              {detectText}
            </p>
            <p className={s.detectHint}>
              Commands below use <b>{shellLabel(currentOs)}</b>
              {userPinned ? " · saved choice" : ""}
            </p>
            {osSeg("detect", "Choose your operating system")}
          </aside>
        </header>

        {/* ── Sticky product switcher ─────────────────────────────── */}
        <div className={s.switcher}>
          <div className={s.switcherInner} role="tablist" aria-label="Rayu products">
            {PRODUCT_ORDER.map((id) => {
              const p = PRODUCTS[id];
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`product-tab-${id}`}
                  aria-selected={product === id}
                  aria-controls="install-panel"
                  tabIndex={product === id ? 0 : -1}
                  className={s.switchBtn}
                  onKeyDown={(e) =>
                    handleTabKeyDown(
                      e,
                      PRODUCT_ORDER,
                      product,
                      goToProduct,
                      "product-tab-",
                    )
                  }
                  onClick={() => goToProduct(id)}
                >
                  <span className={s.switchIcon} aria-hidden="true">
                    <ProductGlyph id={id} size={17} />
                  </span>
                  <span className={s.switchText}>
                    <span className={s.switchName}>{p.name}</span>
                    <span className={s.switchSub}>{p.shortLabel}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── The selected product ────────────────────────────────── */}
        <section
          ref={panelRef}
          key={product}
          id="install-panel"
          className={s.panel}
          role="tabpanel"
          aria-labelledby={`product-tab-${product}`}
        >
          <div className={s.panelHead}>
            <span className={s.icon} aria-hidden="true">
              <ProductGlyph id={product} />
            </span>
            <div className={s.panelTitleText}>
              <h2 className="t-md">{active.name}</h2>
              <p className={s.eyebrow}>{active.eyebrow}</p>
            </div>
            {active.badge && <span className="tag g">{active.badge}</span>}
            {product === "vscode" && (
              <span className="tag">{PRODUCTS.vscode.requirement}</span>
            )}
          </div>

          {product === "desktop" && renderDesktop()}
          {product === "cli" && renderCli()}
          {product === "vscode" && renderVscode()}
          {product === "studio" && renderStudio()}
        </section>

        {/* ── Every surface at a glance ───────────────────────────── */}
        <section className={s.surfacesSec} aria-labelledby="surfaces-title">
          <div className={s.surfacesHead}>
            <span className="label">
              <Glyph kind="cross" />
              All surfaces
            </span>
            <h2 className="d-lg" id="surfaces-title">
              Pick the <em className="s">surface</em> that fits.
            </h2>
            <p className="lead">
              Four ways to run the same agent. Choose one to open its install
              steps above.
            </p>
          </div>

          <div className={s.surfaces}>
            {PRODUCT_ORDER.map((id) => {
              const p = PRODUCTS[id];
              const isActive = product === id;
              return (
                <article
                  key={id}
                  className={`${s.surface}${isActive ? ` ${s.surfaceOn}` : ""}`}
                >
                  <div className={s.surfaceHead}>
                    <span className={s.surfaceIcon} aria-hidden="true">
                      <ProductGlyph id={id} size={16} />
                    </span>
                    <h3>{p.name}</h3>
                    {isActive && <span className="tag g">Showing</span>}
                  </div>
                  <p className={s.surfaceLine}>{p.oneLiner}</p>
                  <p className={s.osHint}>{p.platforms}</p>
                  {p.osDependent && (
                    <p className={s.osHint}>
                      {INSTALL_OS_LABEL[currentOs]}:{" "}
                      {installCommandFor(id, currentOs, channel)}
                    </p>
                  )}
                  <button
                    type="button"
                    className={s.surfacePick}
                    onClick={() => goToProduct(id)}
                  >
                    {isActive ? "Steps shown above" : `Show ${p.name} steps`}
                    <span className={s.surfacePickText} aria-hidden="true"> →</span>
                  </button>
                </article>
              );
            })}
          </div>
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
    </main>
  );
}
