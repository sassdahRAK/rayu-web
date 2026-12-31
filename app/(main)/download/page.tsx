"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CodeXml,
  Copy,
  ExternalLink,
  Globe,
  History,
  Monitor,
  SquareTerminal,
} from "lucide-react";
import GuidedTerminal, { TypedCommand } from "./GuidedTerminal";
import WalkthroughStage from "./WalkthroughStage";
import AuroraField from "../_home/AuroraField";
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
import { useRelayLang } from "../components/relayLang";

/**
 * /download, one product at a time.
 *
 * A rail picks the surface, the card shows exactly one install command for the
 * visitor's OS, and Install copies that command and opens the guided steps. The
 * page never claims to install anything itself: browsers cannot run local
 * commands.
 *
 * Commands are never written here: they come from `lib/installProducts.ts`,
 * which delegates to `lib/cliInstallers.ts` and `lib/desktopInstallers.ts`.
 */

/** Rail order: the CLI is the recommended surface, so it leads. */
const RAIL_ORDER: ProductId[] = ["cli", "desktop", "vscode", "studio"];

/** Rail labels, short enough to stay on one line on narrow screens. */
const RAIL_LABEL: Record<ProductId, string> = {
  cli: "CLI",
  desktop: "Desktop",
  vscode: "VS Code",
  studio: "Web",
};

/** One quiet line under each rail stop. */
const RAIL_SUB: Record<ProductId, string> = {
  cli: "Terminal, one binary",
  desktop: "The desktop app",
  vscode: "Editor extension",
  studio: "Browser, no install",
};

const RAIL_SUB_KM: Record<ProductId, string> = {
  cli: "Terminal, binary តែមួយ",
  desktop: "កម្មវិធី desktop",
  vscode: "ផ្នែកបន្ថែម editor",
  studio: "Browser មិនចាំបាច់ដំឡើង",
};

/** Sub-line under the card title. */
const CARD_SUB: Record<ProductId, string> = {
  cli: "Install from your terminal",
  desktop: "Install from your terminal",
  vscode: "Install from the Marketplace or a terminal",
  studio: "Runs in your browser, nothing to install",
};

const CARD_SUB_KM: Record<ProductId, string> = {
  cli: "ដំឡើងពី terminal របស់អ្នក",
  desktop: "ដំឡើងពី terminal របស់អ្នក",
  vscode: "ដំឡើងពី Marketplace ឬពី terminal",
  studio: "ដំណើរការក្នុង browser មិនចាំបាច់ដំឡើង",
};

/** Installer notes that live in lib/installers (English), shown in Khmer. */
const NOTE_KM: Record<string, string> = {
  "desktop:macos":
    "កម្មវិធីដំឡើងពិនិត្យ checksum SHA-256 ហើយបន្ថែម RayuCode ទៅថត Applications របស់អ្នក។ បន្ទាប់មកវាសម្អាតស្លាក quarantine របស់ macOS។",
  "desktop:linux":
    "ដំឡើង AppImage ដែលបានផ្ទៀងផ្ទាត់ និង desktop entry (មិនត្រូវការ sudo)។ បន្ថែម -s -- --format tar.gz, deb, ឬ rpm សម្រាប់ឯកសារបណ្ណសារ ឬកញ្ចប់ដើម។",
  "desktop:windows":
    "ទាញយកឯកសារដំឡើង NSIS .exe (ឬ portable .zip ជាមួយ -Portable) ផ្ទៀងផ្ទាត់ SHA-256 ជាមួយ SHA256SUMS ហើយដំឡើង។",
  "cli:v3:macos":
    "binary Rust ឯករាជ្យ។ ដំឡើងទៅ ~/.local/bin មិនត្រូវការ sudo។",
  "cli:v3:linux":
    "binary Rust ឯករាជ្យ។ ដំឡើងទៅ ~/.local/bin មិនត្រូវការ sudo។",
  "cli:v3:windows":
    "Windows PowerShell 5.1 ឬ PowerShell 7។ ដំឡើងទៅ %LOCALAPPDATA%\\rayu\\bin មិនត្រូវការ admin។",
  "cli:legacy:macos":
    "CLI Node.js v2 ចាស់។ ដំឡើងទៅ ~/.rayu/bin (ដំឡើង Node ដោយស្វ័យប្រវត្តិបើចាំបាច់)។",
  "cli:legacy:linux":
    "CLI Node.js v2 ចាស់។ ដំឡើងទៅ ~/.rayu/bin (ដំឡើង Node ដោយស្វ័យប្រវត្តិបើចាំបាច់)។",
  "cli:legacy:windows":
    "CLI Node.js v2 ចាស់សម្រាប់ PowerShell 5.1 / 7។ ដំឡើងទៅ %USERPROFILE%\\.rayu\\bin។",
};

const CLI_SUMMARY_KM =
  "ចូលចិត្ត CLI Node.js មុន? ដំឡើងវាដោយផ្ទាល់ជាមួយឯកសារដំឡើង legacy ខាងក្រោម។ ការដំណើរការ `rayu update` ក្រោយមកនឹងធ្វើបច្ចុប្បន្នភាពដោយរលូនទៅ v3 ហើយរក្សា binary ចាស់ជា `rayu-legacy`។";

const STUDIO_FACTS_KM = [
  "គណនី Rayu និងឥណទានដូចគ្នា",
  "ភ្ជាប់ session CLI ឬ VS Code ដែលកំពុងដំណើរការ ដោយប្រើ /web-bridge",
  "មិនមានអ្វីត្រូវទាញយកទេ",
];
/** Roving-tabindex keyboard handling shared by the product rail. */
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

/** Select a command so it can be copied by hand when the clipboard is denied. */
function selectCommand(key: string): void {
  const el = Array.from(document.querySelectorAll<HTMLElement>("[data-cmd]")).find(
    (node) => node.dataset.cmd === key,
  );
  if (!el) return;
  try {
    // TypedCommand paints a decorative overlay over its real command text;
    // select the base span so a manual copy yields the command exactly once.
    const base = el.querySelector<HTMLElement>("[data-cmd-base]") ?? el;
    const range = document.createRange();
    range.selectNodeContents(base);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    el.focus();
  } catch {
    // Selection is a convenience; the status message still explains what to copy.
  }
}

export default function DownloadPage() {
  const [lang] = useRelayLang();
  const km = lang === "km";
  const { os, setOs } = useInstallOs();
  const [horizontalTabs, setHorizontalTabs] = useState(false);
  const pageRef = useRef<HTMLElement | null>(null);
  const osPickerRef = useRef<HTMLDivElement | null>(null);
  const [osMark, setOsMark] = useState<{ x: number; w: number } | null>(null);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)");
    const update = () => setHorizontalTabs(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // OS detection resolves in an effect after hydration. Wait for it before
  // showing the neutral "choose your OS" state so the server markup (and the
  // first paint) stay stable for every visitor.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);

  // Desktop leads: it is the least technical surface to install.
  const [product, setProduct] = useState<ProductId>("desktop");
  const [channel, setChannel] = useState<CliChannel>("v3");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyNotice, setCopyNotice] = useState("");
  const [filled, setFilled] = useState<ProductId[]>([]);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalCopied, setTerminalCopied] = useState(false);

  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Commands need a concrete OS before detection lands; macOS is the documented
  // fallback and matches what the server renders (no hydration mismatch).
  const currentOs: InstallOs = os === "unknown" ? "macos" : os;
  const osUnknown = hydrated && os === "unknown";
  const prompt = promptFor(currentOs);

  const active = PRODUCTS[product];
  const command = installCommandFor(product, currentOs, channel);
  const installKey = `install-${product}-${currentOs}-${channel}`;

  // Sliding accent indicator for the OS tabs: measured from the pressed
  // button so it stays exact in both the inline and the stacked layout, and
  // re-measured on resize, a remount of the card, or when fonts land.
  useEffect(() => {
    const picker = osPickerRef.current;
    if (!picker) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const pressed = picker.querySelector<HTMLElement>('[data-os][aria-pressed="true"]');
      if (!pressed) {
        setOsMark(null);
        return;
      }
      const box = picker.getBoundingClientRect();
      const btn = pressed.getBoundingClientRect();
      if (!btn.width) {
        setOsMark(null);
        return;
      }
      const x = btn.left - box.left - picker.clientLeft;
      const w = btn.width;
      setOsMark((prev) => (prev && prev.x === x && prev.w === w ? prev : { x, w }));
    };

    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(picker);
    picker.querySelectorAll<HTMLElement>("[data-os]").forEach((node) => observer?.observe(node));
    window.addEventListener("resize", measure);
    if (document.fonts?.ready) void document.fonts.ready.then(measure).catch(() => {});
    return () => {
      cancelled = true;
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [currentOs, osUnknown, product, hydrated]);

  // One-shot section entrances: only content that starts below the fold is
  // armed, so server markup, no-JS and the first paint stay fully visible.
  // Each element is released again once its entrance has settled.
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    const viewport = window.innerHeight || document.documentElement.clientHeight;
    const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    const pending = new Set<HTMLElement>();
    const timers = new Map<HTMLElement, number>();

    function onEnd(event: AnimationEvent) {
      const el = event.currentTarget as HTMLElement;
      if (event.target === el) settle(el);
    }

    function settle(el: HTMLElement) {
      el.removeAttribute("data-reveal-armed");
      el.removeAttribute("data-reveal-in");
      el.removeEventListener("animationend", onEnd);
      const timer = timers.get(el);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timers.delete(el);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          pending.delete(el);
          observer.unobserve(el);
          el.setAttribute("data-reveal-in", "");
          el.addEventListener("animationend", onEnd);
          timers.set(el, window.setTimeout(() => settle(el), 2400));
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -4% 0px" },
    );

    for (const el of targets) {
      if (el.getBoundingClientRect().top < viewport * 0.94) continue;
      el.setAttribute("data-reveal-armed", "");
      pending.add(el);
      observer.observe(el);
    }

    return () => {
      observer.disconnect();
      for (const el of pending) el.removeAttribute("data-reveal-armed");
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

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
  const copy = useCallback(
    async (text: string, key: string): Promise<boolean> => {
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
      if (!ok) {
        setCopyNotice(
          km
            ? "មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ។ ពាក្យបញ្ជាត្រូវបានជ្រើសរើស \u2014 សូមចម្លងដោយខ្លួនឯង។"
            : "Couldn\u2019t copy automatically. The command is selected \u2014 copy it manually.",
        );
        selectCommand(key);
        return false;
      }

      setCopyNotice("");
      if (copyTimer.current) clearTimeout(copyTimer.current);
      setCopiedKey(key);
      if (key === installKey) {
        setFilled((list) => (list.includes(product) ? list : [...list, product]));
      }
      copyTimer.current = setTimeout(() => setCopiedKey(null), 1500);
      return true;
    },
    [installKey, product, km],
  );

  const goToProduct = useCallback((next: ProductId) => {
    setProduct(next);
    setCopiedKey(null);
    setCopyNotice("");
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
    setCopyNotice("");
    setTerminalOpen(false);
  }

  function selectChannel(next: CliChannel) {
    setChannel(next);
    setCopiedKey(null);
    setCopyNotice("");
    setTerminalOpen(false);
  }

  /** Copy the visible command, then open the guided steps. */
  function startInstall() {
    // Studio's command runs inside an existing CLI/VS Code session, so there is
    // no installer to walk through: just copy it.
    if (product === "studio") {
      void copy(command, installKey);
      return;
    }
    void copy(command, installKey).then((ok) => {
      setTerminalCopied(ok);
      setTerminalOpen(true);
    });
  }

  /** Paper command row with its own Copy button, used inside <details>. */
  const cmdBox = (text: string, key: string, label: string, p = prompt) => (
    <span className={s.cmdRow}>
      <span className={s.cmdRowText}>
        <span className={s.cmdPrompt} aria-hidden="true">
          {p.trimEnd()}
        </span>{" "}
        <code data-cmd={key} tabIndex={-1}>
          {text}
        </code>
      </span>
      <button
        type="button"
        className={s.copySmall}
        data-on={copiedKey === key}
        aria-label={label}
        onClick={() => void copy(text, key)}
      >
        {copiedKey === key ? (km ? "បានចម្លង" : "Copied") : km ? "ចម្លង" : "Copy"}
      </button>
      <span className="sr-only" role="status">
        {copiedKey === key ? (km ? "បានចម្លងពាក្យបញ្ជា។" : "Command copied.") : ""}
      </span>
    </span>
  );

  function renderDesktop() {
    const p = PRODUCTS.desktop;
    const opt = p.byOs[currentOs];
    const note = (km && NOTE_KM[`desktop:${currentOs}`]) || opt.note;
    return (
      <>
        <p className={s.note}>
          {note}{" "}
          <a className={s.inlineLink} href={opt.scriptPath}>
            {km ? "មើលឯកសារដំឡើង" : "View installer script"}
          </a>
        </p>

        <div className={s.actions}>
          <a
            className={s.secondaryBtn}
            href={p.releasesUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {km ? "ឯកសារដំឡើងទាំងអស់នៅ GitHub Releases" : "All installers on GitHub Releases"}{" "}
            <ExternalLink size={14} aria-hidden="true" />
            <span className="sr-only">{km ? " (បើកក្នុងផ្ទាំងថ្មី)" : " (opens in a new tab)"}</span>
          </a>
        </div>

        <details className={s.details}>
          <summary>{km ? "ដកដំឡើង" : "Uninstall"}</summary>
          <div className={s.detailsBody}>
            {currentOs === "windows" ? (
              <code className={s.plainCode}>{opt.uninstallCmd}</code>
            ) : (
              cmdBox(
                opt.uninstallCmd,
                `desktop-uninstall-${opt.os}`,
                km
                  ? `ចម្លងពាក្យបញ្ជាដកដំឡើង RayuCode Desktop ${opt.label}`
                  : `Copy the RayuCode Desktop ${opt.label} uninstall command`,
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
    const note = (km && NOTE_KM[`cli:${channel}:${currentOs}`]) || opt.note;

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
                {km ? "ប្តូរទៅ v3 (Rust) →" : "Switch to v3 (Rust) →"}
              </button>
            </div>
            <p>{km && legacy ? CLI_SUMMARY_KM : entry.meta.summary}</p>
          </div>
        )}

        <details className={s.details}>
          <summary>{km ? "ធ្វើបច្ចុប្បន្នភាព និងដកដំឡើង" : "Update & uninstall"}</summary>
          <div className={s.detailsBody}>
            {legacy ? (
              <div>
                <span className={s.detailsLabel}>
                  {km ? "ជម្រើសផ្សេង៖ ដំឡើង legacy តាម npm (Node ≥ 18)" : "Alternative: install legacy via npm (Node ≥ 18)"}
                </span>
                {cmdBox(
                  entry.meta.npmFallbackCmd ?? "",
                  "legacy-npm",
                  km ? "ចម្លងពាក្យបញ្ជាដំឡើង legacy npm" : "Copy the legacy npm install command",
                )}
              </div>
            ) : (
              <div>
                <span className={s.detailsLabel}>
                  {km ? "ធ្វើបច្ចុប្បន្នភាពទៅកំណែ v3 ថ្មីបំផុត" : "Update to the latest v3 release"}
                </span>
                {cmdBox(
                  "rayu update",
                  "cli-update",
                  km ? "ចម្លងពាក្យបញ្ជាធ្វើបច្ចុប្បន្នភាព Rayu CLI" : "Copy the Rayu CLI update command",
                )}
              </div>
            )}
            <div>
              <span className={s.detailsLabel}>
                {km
                  ? `ដកដំឡើង (${opt.label}) បន្ទាប់មកលុប ${opt.installDir} ប្រសិនបើអ្នកចង់លុបទិន្នន័យផងដែរ`
                  : `Uninstall (${opt.label}), then remove ${opt.installDir} if you want your data gone too`}
              </span>
              {cmdBox(
                opt.uninstallCmd,
                `uninstall-${channel}-${opt.os}`,
                km
                  ? `ចម្លងពាក្យបញ្ជាដកដំឡើង ${entry.meta.label} ${opt.label}`
                  : `Copy the ${entry.meta.label} ${opt.label} uninstall command`,
              )}
            </div>
          </div>
        </details>

        <details className={s.details}>
          <summary>
            {km ? "ភាពឆបគ្នា និងទីតាំងដំឡើង" : "Compatibility & install path"}
          </summary>
          <div className={s.detailsBody}>
            <p className={s.detailsText}>{note}</p>
          </div>
        </details>

        <div className={s.cliFoot}>
          <p className={s.cliNext}>
            {km ? (
              <>
                ដំណើរការ <code>rayu</code> ក្នុង terminal ថ្មី។
              </>
            ) : (
              <>
                Run <code>rayu</code> in a new terminal.
              </>
            )}
          </p>
          <div className={s.cliLinks}>
            <a className={s.inlineLink} href={opt.scriptPath}>
              {km ? "មើលឯកសារដំឡើង" : "View installer script"}
            </a>
            {!legacy && (
              <button
                type="button"
                className={s.legacySwitchBtn}
                onClick={() => selectChannel("legacy")}
              >
                {km ? "ត្រូវការឯកសារដំឡើង Node v2 ចាស់ឬ?" : "Need the legacy Node v2 installer?"}
              </button>
            )}
          </div>
        </div>
      </>
    );
  }

  function renderVscode() {
    const p = PRODUCTS.vscode;
    return (
      <>
        <div className={s.actions}>
          <a className={s.primaryBtn} href={p.protocolUrl}>
            {km ? "ដំឡើងក្នុង VS Code" : "Install in VS Code"}{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a
            className={s.secondaryBtn}
            href={p.marketplaceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {km ? "មើលនៅ Marketplace" : "View on Marketplace"}{" "}
            <ExternalLink size={14} aria-hidden="true" />
            <span className="sr-only">{km ? " (បើកក្នុងផ្ទាំងថ្មី)" : " (opens in a new tab)"}</span>
          </a>
        </div>

        <p className={s.orLine}>
          {km ? (
            <>
              ឬដំណើរការពាក្យបញ្ជាខាងលើក្នុង {INSTALL_OS_LABEL[currentOs]} (
              {shellLabel(currentOs)})។ ការណែនាំពេញលេញមាននៅ{" "}
            </>
          ) : (
            <>
              Or run the command above in {INSTALL_OS_LABEL[currentOs]} ({shellLabel(currentOs)}). Full
              walkthrough in the{" "}
            </>
          )}
          <Link className={s.inlineLink} href={p.docsPath}>
            {km ? "ការណែនាំផ្នែកបន្ថែម" : "extension guide"}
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
            className={s.primaryBtn}
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {km ? "បើក Rayu Studio" : "Open Rayu Studio"}{" "}
            <ExternalLink size={16} aria-hidden="true" />
            <span className="sr-only">{km ? " (បើកក្នុងផ្ទាំងថ្មី)" : " (opens in a new tab)"}</span>
          </a>
        </div>

        <ul className={s.facts}>
          {(km ? STUDIO_FACTS_KM : p.facts).map((fact) => (
            <li key={fact} className={s.fact}>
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
        return `${PRODUCTS.vscode.requirement} · Marketplace`;
      case "studio":
        return km ? "Browser មិនចាំបាច់ដំឡើង" : "Browser, no install";
    }
  }

  const commandLabel =
    product === "studio"
      ? km
        ? "ពាក្យបញ្ជា session"
        : "Session command"
      : currentOs === "windows"
        ? km
          ? "ពាក្យបញ្ជា PowerShell"
          : "PowerShell command"
        : km
          ? "ពាក្យបញ្ជា terminal"
          : "Terminal command";

  return (
    <main className={s.page} ref={pageRef}>
      <div className={s.wrap}>
        {/* Head + rail + install card. One box so the phone rail can be sticky
            for exactly this span and stop before the walkthrough. */}
        <div className={s.top}>
          <div className={s.heroField} aria-hidden="true">
            <AuroraField variant="hero" intensity={0.6} />
          </div>
          <header className={s.head}>
            <h1 className={s.title}>{km ? "ដំឡើង Rayu" : "Install Rayu"}</h1>
            <p className={s.lede}>
              {km
                ? "ជ្រើសផ្ទៃមួយ ចម្លងពាក្យបញ្ជាមួយ ហើយអនុវត្តតាមជំហាន។ ដំណើរការលើ macOS, Linux និង Windows; Rayu Studio ដំណើរការក្នុង browser ដោយមិនចាំបាច់ដំឡើងអ្វីទេ។"
                : "Pick a surface, copy one command, and follow the steps. Works on macOS, Linux and Windows; Rayu Studio runs in the browser with nothing to install."}
            </p>
          </header>

          <div className={s.installer}>
            <nav
              className={s.rail}
              role="tablist"
              aria-orientation={horizontalTabs ? "horizontal" : "vertical"}
              aria-label={km ? "ផលិតផល Rayu" : "Rayu products"}
            >
              {RAIL_ORDER.map((id, i) => {
                const isFilled = filled.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`product-tab-${id}`}
                    aria-selected={product === id}
                    aria-controls="install-panel"
                    tabIndex={product === id ? 0 : -1}
                    className={s.railItem}
                    data-filled={isFilled}
                    onKeyDown={(e) =>
                      handleTabKeyDown(e, RAIL_ORDER, product, goToProduct, "product-tab-")
                    }
                    onClick={() => goToProduct(id)}
                  >
                    <span className={s.railNode} aria-hidden="true">
                      {isFilled ? (
                        <Check size={13} strokeWidth={2.6} />
                      ) : (
                        String(i + 1).padStart(2, "0")
                      )}
                    </span>
                    <span className={s.railCopy}>
                      <span className={s.railLabel}>{RAIL_LABEL[id]}</span>
                      <span className={s.railSub}>{km ? RAIL_SUB_KM[id] : RAIL_SUB[id]}</span>
                    </span>
                    <span className={s.railChevron} aria-hidden="true">
                      <ChevronRight size={16} />
                    </span>
                    {isFilled && (
                      <span className="sr-only">
                        {km ? " (បានចម្លងពាក្យបញ្ជា)" : " (command copied)"}
                      </span>
                    )}
                  </button>
                );
              })}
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
                  <p className={s.cardSub}>{km ? CARD_SUB_KM[product] : CARD_SUB[product]}</p>
                </div>

                <div className={s.cardControls}>
                  {product === "cli" ? (
                    <label className={s.versionControl}>
                      <span className="sr-only">{km ? "កំណែ" : "Version"}</span>
                      <select
                        className={s.versionSelect}
                        value={channel}
                        onChange={(e) => selectChannel(e.target.value as CliChannel)}
                      >
                        {(["v3", "legacy"] as const).map((ch) => (
                          <option key={ch} value={ch}>
                            {channelName(CLI_CHANNEL_META[ch])} · {CLI_CHANNEL_META[ch].version}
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

                  <div
                    ref={osPickerRef}
                    className={s.osPicker}
                    role="group"
                    aria-label={km ? "ប្រព័ន្ធប្រតិបត្តិការ" : "Operating system"}
                    data-indicator={osMark ? "on" : "off"}
                  >
                    <span
                      className={s.osIndicator}
                      aria-hidden="true"
                      style={
                        {
                          transform: `translate3d(${osMark?.x ?? 0}px, 0, 0)`,
                          width: `${osMark?.w ?? 0}px`,
                        } as CSSProperties
                      }
                    />
                    {INSTALL_OS_ORDER.map((osId) => (
                      <button
                        key={osId}
                        type="button"
                        data-os={osId}
                        aria-pressed={!osUnknown && currentOs === osId}
                        onClick={() => selectOs(osId)}
                      >
                        {INSTALL_OS_LABEL[osId]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {osUnknown && product !== "studio" ? (
                <div className={s.osPrompt} role="status">
                  <Monitor size={20} aria-hidden="true" />
                  <div>
                    <p className={s.osPromptTitle}>
                      {km
                        ? "ជ្រើសប្រព័ន្ធប្រតិបត្តិការរបស់កុំព្យូទ័រអ្នក"
                        : "Choose your computer's operating system"}
                    </p>
                    <p className={s.osPromptText}>
                      {km
                        ? "ជ្រើស Windows, Linux ឬ macOS ខាងលើ ដើម្បីមើលពាក្យបញ្ជារបស់វា។"
                        : "Pick Windows, Linux or macOS above to see its command."}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className={s.cmdBar}>
                    <div className={s.cmdMeta}>
                      <span className={s.cmdLabel}>
                        <SquareTerminal size={15} aria-hidden="true" /> {commandLabel}
                      </span>
                      <span className={s.cmdShell}>
                        {product === "studio" ? "session" : shellLabel(currentOs)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={s.cmdCopy}
                      data-copied={copiedKey === installKey || undefined}
                      aria-label={
                        km
                          ? `ចម្លងពាក្យបញ្ជា ${RAIL_LABEL[product]}`
                          : `Copy the ${RAIL_LABEL[product]} command`
                      }
                      onClick={() => void copy(command, installKey)}
                    >
                      {copiedKey === installKey ? (
                        <Check size={15} aria-hidden="true" />
                      ) : (
                        <Copy size={15} aria-hidden="true" />
                      )}
                      {copiedKey === installKey ? (km ? "បានចម្លង" : "Copied") : km ? "ចម្លង" : "Copy"}
                    </button>
                    <TypedCommand
                      className={s.cmdText}
                      text={command}
                      cmdKey={installKey}
                      resetKey={installKey}
                    />
                    {(product === "vscode" || product === "studio") && (
                      <p className={s.cmdHint}>
                        {product === "studio" ? (
                          km
                            ? "បិទភ្ជាប់ក្នុង session CLI ឬ VS Code របស់អ្នក។"
                            : "Paste into your CLI or VS Code session."
                        ) : (
                          <button type="button" className={s.guideBtn} onClick={startInstall}>
                            {km ? "បង្ហាញជំហានដំឡើង" : "Show install steps"}
                          </button>
                        )}
                      </p>
                    )}
                  </div>
                  <span className="sr-only" role="status">
                    {copiedKey === installKey
                      ? km
                        ? "បានចម្លងពាក្យបញ្ជា។"
                        : "Command copied."
                      : copyNotice}
                  </span>

                  {(product === "cli" || product === "desktop") && (
                    <div className={s.ctaRow}>
                      <button type="button" className={s.primaryBtn} onClick={startInstall}>
                        {km ? "ដំឡើង Rayu" : "Install Rayu"}{" "}
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {product === "desktop" && renderDesktop()}
                  {product === "cli" && renderCli()}
                  {product === "vscode" && renderVscode()}
                  {product === "studio" && renderStudio()}
                </>
              )}
            </section>
          </div>
        </div>

        {/* ── Walkthrough ─────────────────────────────────────────── */}
        <section className={s.demo} aria-labelledby="walkthrough-title" data-reveal="">
          <div className={s.demoHead}>
            <h2 className={s.demoTitle} id="walkthrough-title">
              {km ? "ការណែនាំមួយជំហានម្តង" : "Walkthrough"}
            </h2>
            {(!osUnknown || product === "studio") && (
              <span className={s.demoCaption}>{demoCaption()}</span>
            )}
          </div>
          {product === "studio" ? (
            <p className={s.demoCard}>
              {km ? (
                <>
                  Rayu Studio ដំណើរការក្នុង browser។ ភ្ជាប់ session CLI ឬ VS Code ដែលកំពុងដំណើរការ
                  ដោយប្រើ <code>/web-bridge</code>។
                </>
              ) : (
                <>
                  Rayu Studio runs in the browser. Connect a running CLI or VS Code session with{" "}
                  <code>/web-bridge</code>.
                </>
              )}
            </p>
          ) : osUnknown ? (
            <p className={s.demoCard}>
              {km
                ? "ជ្រើសប្រព័ន្ធប្រតិបត្តិការរបស់កុំព្យូទ័រអ្នកខាងលើ ដើម្បីមើលការណែនាំ។"
                : "Choose your computer's operating system above to see the walkthrough."}
            </p>
          ) : (
            <WalkthroughStage
              product={product}
              os={currentOs}
              channel={product === "cli" ? channel : "v3"}
            />
          )}
        </section>

        {/* ── What's next ─────────────────────────────────────────── */}
        <section className={s.nextSection} aria-labelledby="next-title">
          <div className={s.nextHead} data-reveal="">
            <h2 id="next-title">
              {km ? "ចូលគណនី ជ្រើសម៉ូដែល ចាប់ផ្តើម។" : "Sign in, pick a model, start."}
            </h2>
            <p className={s.nextLead}>
              {km
                ? "ការត្រួតពិនិត្យបីដងបន្ទាប់ពីការដំឡើងបញ្ចប់។"
                : "Three checks once the installer finishes."}
            </p>
          </div>

          <div className={s.next}>
            <article className={s.nextStep} data-reveal="" style={{ "--reveal-i": 0 } as CSSProperties}>
              <span className={s.nextNum} aria-hidden="true">
                01
              </span>
              <h3>{km ? "ពិនិត្យការដំឡើង" : "Check the install"}</h3>
              <p>
                {km ? (
                  <>
                    បើក terminal ថ្មីដើម្បីឲ្យ PATH ផ្ទុកឡើងវិញ បន្ទាប់មកដំណើរការ{" "}
                    <code className={s.chip}>rayu version</code>។
                  </>
                ) : (
                  <>
                    Open a new terminal so PATH reloads, then run{" "}
                    <code className={s.chip}>rayu version</code>.
                  </>
                )}
              </p>
              <Link className={s.nextLink} href="/docs/01-installation">
                {km ? "ការណែនាំដំឡើង" : "Installation guide"}{" "}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </article>

            <article className={s.nextStep} data-reveal="" style={{ "--reveal-i": 1 } as CSSProperties}>
              <span className={s.nextNum} aria-hidden="true">
                02
              </span>
              <h3>{km ? "ចូលគណនី" : "Sign in"}</h3>
              <p>
                {km ? (
                  <>
                    ដំណើរការ <code className={s.chip}>rayu</code> ហើយជ្រើស Sign in។ browser បើក
                    អ្នកអនុម័ត ហើយ terminal បញ្ចប់ដោយខ្លួនឯង។ ឬកំណត់ RAYU_API_KEY។
                  </>
                ) : (
                  <>
                    Run <code className={s.chip}>rayu</code> and choose Sign in. Your browser opens,
                    you approve, and the terminal finishes on its own. Or set RAYU_API_KEY.
                  </>
                )}
              </p>
              <Link className={s.nextLink} href="/docs/02-quickstart">
                {km ? "ការណែនាំចាប់ផ្តើមរហ័ស" : "Quickstart guide"}{" "}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </article>

            <article className={s.nextStep} data-reveal="" style={{ "--reveal-i": 2 } as CSSProperties}>
              <span className={s.nextNum} aria-hidden="true">
                03
              </span>
              <h3>{km ? "ជ្រើសម៉ូដែល" : "Pick a model"}</h3>
              <p>
                {km ? (
                  <>
                    ដំណើរការ <code className={s.chip}>/model</code> ដើម្បីជ្រើសពីកាតាឡុកដែល Rayu
                    បម្រើ។ ម៉ូដែលនីមួយៗមានអត្រាឥណទានរៀងៗខ្លួន។
                  </>
                ) : (
                  <>
                    Run <code className={s.chip}>/model</code> to choose from the hosted catalog. Each
                    hosted model has its own credit rate.
                  </>
                )}
              </p>
              <Link className={s.nextLink} href="/models">
                {km ? "ប្រៀបធៀបម៉ូដែល" : "Compare models"}{" "}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </article>
          </div>

          <p className={s.foot} data-reveal="">
            {km ? (
              <>
                ចូលចិត្តប្រើ browser?{" "}
                <a
                  className={s.inlineLink}
                  href={PRODUCTS.studio.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  សាកល្បង Rayu Studio
                  <ExternalLink size={12} aria-hidden="true" />
                  <span className="sr-only"> (បើកក្នុងផ្ទាំងថ្មី)</span>
                </a>
                បន្ទាប់មកភ្ជាប់ session CLI ឬ VS Code ជាមួយ <code>/web-bridge</code>។
              </>
            ) : (
              <>
                Prefer the browser?{" "}
                <a
                  className={s.inlineLink}
                  href={PRODUCTS.studio.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Try Rayu Studio
                  <ExternalLink size={12} aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                , then connect a CLI or VS Code session to it with <code>/web-bridge</code>.
              </>
            )}
          </p>
        </section>
      </div>

      <GuidedTerminal
        open={terminalOpen}
        onClose={() => setTerminalOpen(false)}
        command={command}
        os={currentOs}
        product={product}
        productName={active.name}
        copied={terminalCopied}
      />
    </main>
  );
}
