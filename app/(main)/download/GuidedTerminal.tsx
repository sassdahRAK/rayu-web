"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Copy, X } from "lucide-react";
import { promptFor, shellLabel, type ProductId } from "@/lib/installProducts";
import type { InstallOs } from "@/lib/installOs";
import { useRelayLang } from "../components/relayLang";
import s from "./download.module.css";

/**
 * GuidedTerminal
 *
 * The dialog behind the Install action on `/download`. A browser cannot open
 * Terminal or run a local command, so this walks the visitor through what to
 * type in their own terminal. The setup stepper inside is progress only: Copy
 * and every step stay usable at all times, and closing never depends on it.
 */

interface GuidedTerminalProps {
  open: boolean;
  onClose: () => void;
  command: string;
  os: InstallOs;
  product: ProductId;
  productName: string;
  /** True when the page's copy already succeeded before the dialog opened. */
  copied: boolean;
}

interface SetupStep {
  id: string;
  label: string;
  title: string;
  content: ReactNode;
}

const TITLE_ID = "guided-terminal-title";

/** How long a copy button keeps its check + "Copied" state. */
const COPIED_MS = 1500;

/** Type-in pacing: about 24ms a character, capped so long commands stay quick. */
const TYPE_STEP_MS = 24;
const TYPE_TOTAL_MS = 1200;

/** Where to find a terminal on each OS, in the words the OS itself uses. */
const OPEN_TERMINAL_HINT: Record<InstallOs, string> = {
  macos: "\u2318 + Space, type Terminal, press Return",
  linux: "Ctrl + Alt + T",
  windows: "Win + X, then Terminal (or PowerShell)",
};

const OPEN_TERMINAL_HINT_KM: Record<InstallOs, string> = {
  macos: "\u2318 + Space វាយ Terminal ហើយចុច Return",
  linux: "Ctrl + Alt + T",
  windows: "Win + X បន្ទាប់មក Terminal (ឬ PowerShell)",
};

/** Clipboard write with a last-resort fallback for insecure contexts. */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or insecure context: try the textarea fallback below.
  }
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
    return false;
  }
}

/**
 * TypedCommand
 *
 * The real install command shown as a terminal line. It types itself in once
 * when the bar scrolls into view — and again whenever the OS tab, product or
 * CLI channel changes the command — then leaves a 1s blinking cursor.
 *
 * The full command is the element's own text (`cmdBase`), so assistive tech,
 * select-all and Copy always read the whole string. While typing, the same
 * glyphs are painted in an overlay on top and the base goes transparent: the
 * base still reserves the finished height, so nothing on the page shifts.
 * The cursor blink is an ambient loop — it only runs while the bar is on
 * screen, the tab is visible and motion is allowed, and is a still frame
 * under `prefers-reduced-motion: reduce`.
 */
export function TypedCommand({
  text,
  resetKey,
  cmdKey,
  className,
}: {
  text: string;
  /** A new OS tab, product or channel changes this and retypes the command. */
  resetKey: string;
  /** data-cmd key the page uses to select the command when copy is blocked. */
  cmdKey: string;
  className?: string;
}) {
  const chars = useMemo(() => Array.from(text), [text]);
  // null = whole command, no typing layer (SSR, no-JS and reduced motion).
  const [typed, setTyped] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const hostRef = useRef<HTMLElement | null>(null);
  const firstRef = useRef(true);

  // Ambient gate for the cursor blink: on screen, tab visible, motion allowed.
  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = false;
    let observer: IntersectionObserver | null = null;
    const sync = () => setLive(onScreen && !document.hidden && !motion.matches);

    if (typeof IntersectionObserver === "undefined") {
      onScreen = true;
      sync();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          onScreen = entries.some((entry) => entry.isIntersecting);
          sync();
        },
        { threshold: 0.1 },
      );
      observer.observe(node);
    }

    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // One-shot type-in, repeated only when the command itself changes.
  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isFirst = firstRef.current;
    firstRef.current = false;
    setTyped(null);
    if (motion.matches || chars.length === 0) return;

    let interval: number | undefined;
    const stop = () => {
      if (interval !== undefined) window.clearInterval(interval);
      interval = undefined;
    };
    const start = () => {
      stop();
      const total = Math.min(TYPE_TOTAL_MS, Math.max(420, chars.length * TYPE_STEP_MS));
      const step = Math.max(8, total / chars.length);
      let count = 0;
      setTyped(0);
      interval = window.setInterval(() => {
        count += 1;
        if (count >= chars.length) {
          stop();
          setTyped(null);
          return;
        }
        setTyped(count);
      }, step);
    };

    const inViewport = () =>
      node.getBoundingClientRect().top < (window.innerHeight || document.documentElement.clientHeight);

    // First paint: the server-rendered command is already whole on wide
    // layouts, so it stays still; a bar below the fold types when it scrolls in.
    if (isFirst && inViewport()) return;
    if (typeof IntersectionObserver === "undefined") {
      if (!isFirst && inViewport()) start();
      return stop;
    }
    if (!isFirst && inViewport()) {
      start();
      return stop;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [resetKey, text, chars.length]);

  const typing = typed !== null;
  return (
    <code
      ref={hostRef}
      className={className}
      data-cmd={cmdKey}
      data-typing={typing ? "on" : undefined}
      data-live={live && !typing ? "on" : undefined}
      tabIndex={0}
    >
      <span className={s.cmdBase} data-cmd-base="">
        {text}
      </span>
      {typing ? (
        <span className={s.cmdOverlay} aria-hidden="true">
          {chars.slice(0, typed ?? 0).join("")}
          <span className={s.cmdCursor} aria-hidden="true" />
        </span>
      ) : (
        <span className={s.cmdCursor} aria-hidden="true" />
      )}
    </code>
  );
}

export default function GuidedTerminal({
  open,
  onClose,
  command,
  os,
  product,
  productName,
  copied,
}: GuidedTerminalProps) {
  const [lang] = useRelayLang();
  const km = lang === "km";
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const codeRef = useRef<HTMLElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  const [active, setActive] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [localCopied, setLocalCopied] = useState(false);
  const [copiedFlash, setCopiedFlash] = useState(false);
  const [status, setStatus] = useState("");
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const steps: SetupStep[] = [];
  const copyDone = copied || localCopied;

  steps.push({
    id: "copy",
    label: km ? "ចម្លង" : "Copy",
    title: km ? "ចម្លងពាក្យបញ្ជា" : "Copy the command",
    content: (
      <p>
        {copyDone
          ? km
            ? "ពាក្យបញ្ជានៅលើ clipboard របស់អ្នក។"
            : "The command is on your clipboard."
          : km
            ? "ប្រើ ចម្លង លើពាក្យបញ្ជាខាងលើ ដើម្បីដាក់វានៅលើ clipboard។ ប្រសិនបើ browser ទប់ស្កាត់ clipboard ពាក្យបញ្ជាត្រូវបានជ្រើសរើសឲ្យអ្នក ហើយអ្នកអាចចម្លងដោយដៃ។"
            : "Use Copy on the command above to put it on your clipboard. If the browser blocks the clipboard, the command is selected for you and you can copy it by hand."}
      </p>
    ),
  });

  steps.push({
    id: "run",
    label: km ? "ដំណើរការ" : "Run",
    title:
      os === "windows"
        ? km
          ? "ដំណើរការវាក្នុង PowerShell"
          : "Run it in PowerShell"
        : km
          ? "ដំណើរការវាក្នុង Terminal"
          : "Run it in Terminal",
    content: (
      <>
        <p>
          {km ? "បើក Terminal៖" : "Open Terminal:"}{" "}
          <span className={s.kbd}>{(km ? OPEN_TERMINAL_HINT_KM : OPEN_TERMINAL_HINT)[os]}</span>
        </p>
        <p>
          {product === "vscode"
            ? km
              ? `បិទភ្ជាប់ពាក្យបញ្ជា ហើយចុច Return ដើម្បីដំឡើងផ្នែកបន្ថែមជាមួយ ${shellLabel(os)} ក្នុង ${os === "macos" ? "macOS" : os === "linux" ? "Linux" : "Windows"}។ អ្នកក៏អាចប្រើ Install in VS Code នៅលើទំព័រនេះដែរ។`
              : `Paste the command and press Return to install the extension with the ${shellLabel(os)} in ${os === "macos" ? "macOS" : os === "linux" ? "Linux" : "Windows"}. You can also use Install in VS Code on this page.`
            : km
              ? "បិទភ្ជាប់វា ហើយចុច Return។ កម្មវិធីដំឡើងផ្ទៀងផ្ទាត់ checksum SHA-256 មុនពេលជំនួសអ្វីមួយ។"
              : "Paste it and press Return. The installer verifies the SHA-256 checksum before anything is replaced."}
        </p>
      </>
    ),
  });

  steps.push({
    id: "signin",
    label: km ? "ចូលគណនី" : "Sign in",
    title: km ? "ចូលគណនីដោយ Rayu" : "Sign in with Rayu",
    content:
      product === "cli" ? (
        <>
          <p>
            {km ? (
              <>
                បើក terminal ថ្មី ហើយដំណើរការ <code className={s.inlineCode}>rayu</code>។
                នៅការបើកលើកដំបូង ជ្រើស Sign in៖ browser បើក អ្នកអនុម័ត ហើយ terminal បញ្ចប់ដោយខ្លួនឯង។
                ឬកំណត់ <code className={s.inlineCode}>RAYU_API_KEY</code> ក្នុងបរិស្ថានរបស់អ្នក។
              </>
            ) : (
              <>
                Open a new terminal and run <code className={s.inlineCode}>rayu</code>. On first launch
                choose Sign in: your browser opens, you approve, and the terminal finishes on its own.
                Or set <code className={s.inlineCode}>RAYU_API_KEY</code> in your environment.
              </>
            )}
          </p>
          <p>
            <Link className={s.dialogLink} href="/docs/02-quickstart">
              {km ? "ការណែនាំចាប់ផ្តើមរហ័ស" : "Quickstart guide"}
            </Link>
          </p>
        </>
      ) : product === "desktop" ? (
        <>
          <p>
            {km
              ? "ចូលគណនីពីអេក្រង់ស្វាគមន៍ ឬ Settings → Account & Usage។ RayuCode Desktop រក្សាការចូលគណនីរៀងៗខ្លួន ដាច់ដោយឡែកពី CLI។"
              : "Sign in from the welcome screen or Settings → Account & Usage. RayuCode Desktop keeps its own sign-in, separate from the CLI."}
          </p>
          <p>
            <Link className={s.dialogLink} href="/docs/02-quickstart">
              {km ? "ការណែនាំចាប់ផ្តើមរហ័ស" : "Quickstart guide"}
            </Link>
          </p>
        </>
      ) : (
        <>
          <p>
            {km
              ? "ចូលគណនីតាមរយៈអ្នកផ្តល់ការផ្ទៀងផ្ទាត់ Rayu ដែលមានក្នុង VS Code។ ផ្នែកបន្ថែមចូលគណនីដាច់ដោយឡែកពី CLI និង Desktop។"
              : "Sign in through VS Code’s built-in Rayu authentication provider. The extension signs in separately from the CLI and Desktop."}
          </p>
          <p>
            <Link className={s.dialogLink} href="/docs/02-quickstart">
              {km ? "ការណែនាំចាប់ផ្តើមរហ័ស" : "Quickstart guide"}
            </Link>
          </p>
        </>
      ),
  });

  steps.push({
    id: "model",
    label: km ? "ជ្រើសម៉ូដែល" : "Pick a model",
    title: km ? "ជ្រើសម៉ូដែល" : "Pick a model",
    content: (
      <>
        <p>
          {product === "cli"
            ? km
              ? "ដំណើរការ /model ដើម្បីជ្រើសម៉ូដែលសម្រាប់ការងារចម្បង។ ម៉ូដែលដែល Rayu បម្រើនីមួយៗមានអត្រាឥណទានរៀងៗខ្លួន ហើយម៉ូដែលផ្សេងទៀតអាចដំណើរការ subagent។"
              : "Run /model to choose the model for the main work. Every hosted model has its own credit rate, and other models can run subagents."
            : km
              ? "ជ្រើសម៉ូដែលសម្រាប់ការងារចម្បង។ ម៉ូដែលដែល Rayu បម្រើនីមួយៗមានអត្រាឥណទានរៀងៗខ្លួន ហើយម៉ូដែលផ្សេងទៀតអាចដំណើរការ subagent។"
              : "Choose a model for the main work. Every hosted model has its own credit rate, and other models can run subagents."}
        </p>
        <p>
          <Link className={s.dialogLink} href="/models">
            {km ? "ប្រៀបធៀបម៉ូដែល និងអត្រា" : "Compare models and rates"}
          </Link>
        </p>
      </>
    ),
  });

  // The page passes an inline callback, so keep the latest one in a ref instead
  // of re-running the open effect (which would mis-capture the focus target).
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Reset the guide each time it opens. A successful copy on the page already
  // completes step one.
  useEffect(() => {
    if (!open) return;
    setActive(0);
    setLocalCopied(false);
    setCopiedFlash(false);
    setStatus("");
    setDone(copied ? ["copy"] : []);
  }, [open, copied]);

  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );

  // Esc closes, Tab stays inside the dialog, the body stops scrolling, and
  // focus moves to Close and returns to the opener on cleanup.
  useEffect(() => {
    if (!open) return;

    restoreRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === closeRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreRef.current?.focus();
      restoreRef.current = null;
    };
  }, [open]);

  const onBackdropClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) onCloseRef.current();
    },
    [],
  );

  /** Select the command so it can be copied by hand when the clipboard is denied. */
  const selectCommand = useCallback(() => {
    const el = codeRef.current;
    if (!el) return;
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      el.focus();
    } catch {
      // Selection is a convenience: the message still tells the visitor what to copy.
    }
  }, []);

  const copyLocally = useCallback(async () => {
    const ok = await writeClipboard(command);
    if (ok) {
      setLocalCopied(true);
      setCopiedFlash(true);
      if (flashTimer.current) clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setCopiedFlash(false), COPIED_MS);
      setStatus(km ? "បានចម្លងពាក្យបញ្ជា។" : "Command copied.");
      setDone((list) => (list.includes("copy") ? list : [...list, "copy"]));
    } else {
      setLocalCopied(false);
      setStatus(
        km
          ? "មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ។ ពាក្យបញ្ជាត្រូវបានជ្រើសរើស \u2014 សូមចម្លងដោយខ្លួនឯង។"
          : "Couldn\u2019t copy automatically. The command is selected \u2014 copy it manually.",
      );
      selectCommand();
    }
  }, [command, km, selectCommand]);

  if (!open) return null;

  const activeStep = steps[active];
  const progress = steps.length > 1 ? (active / (steps.length - 1)) * 100 : 0;

  const goNext = () => {
    setDone((list) => (list.includes(activeStep.id) ? list : [...list, activeStep.id]));
    setActive((i) => Math.min(i + 1, steps.length - 1));
  };

  const finish = () => {
    setDone((list) => (list.includes(activeStep.id) ? list : [...list, activeStep.id]));
    onCloseRef.current();
  };

  return (
    <div className={s.overlay} onClick={onBackdropClick}>
      <div
        ref={dialogRef}
        className={s.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
      >
        <div className={s.dialogHead}>
          <div>
            <h2 className={s.dialogTitle} id={TITLE_ID}>
              {km ? "ដំណើរការកម្មវិធីដំឡើង" : "Run the installer"}
            </h2>
            <p className={s.dialogSub}>{productName}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className={s.dialogClose}
            onClick={onClose}
            aria-label={km ? "បិទការណែនាំដំឡើង" : "Close the installer guide"}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className={s.dialogCmd}>
          <span className={s.dialogPrompt} aria-hidden="true">
            {promptFor(os).trimEnd()}
          </span>
          <code ref={codeRef} tabIndex={-1} className={s.dialogCmdText}>
            {command}
          </code>
          <button
            type="button"
            className={s.dialogCopy}
            data-copied={copiedFlash || undefined}
            onClick={() => void copyLocally()}
          >
            {copiedFlash ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            {copiedFlash ? (km ? "បានចម្លង" : "Copied") : km ? "ចម្លង" : "Copy"}
          </button>
        </div>

        <ol
          className={s.stepper}
          style={{ "--rayu-step-progress": `${progress}%` } as CSSProperties}
          aria-label={km ? "ជំហានរៀបចំ" : "Setup steps"}
        >
          {steps.map((step, i) => {
            const isDone = done.includes(step.id);
            return (
              <li key={step.id} className={s.stepperItem}>
                <button
                  type="button"
                  className={s.stepperBtn}
                  data-done={isDone}
                  aria-current={i === active ? "step" : undefined}
                  aria-label={
                    km
                      ? `ជំហាន ${i + 1} ក្នុងចំណោម ${steps.length}: ${step.title}${isDone ? ", រួចរាល់" : ""}`
                      : `Step ${i + 1} of ${steps.length}: ${step.title}${isDone ? ", done" : ""}`
                  }
                  onClick={() => setActive(i)}
                >
                  <span className={s.stepperNode} aria-hidden="true">
                    {isDone ? <Check size={14} strokeWidth={2.5} /> : i + 1}
                  </span>
                  <span className={s.stepperLabel}>{step.label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className={s.stepPanel}>
          <p className={s.stepEyebrow}>
            {km ? `ជំហាន ${active + 1} ក្នុងចំណោម ${steps.length}` : `Step ${active + 1} of ${steps.length}`}
          </p>
          <h3 className={s.stepTitle}>{activeStep.title}</h3>
          <div className={s.stepBody}>{activeStep.content}</div>
          <div className={s.stepActions}>
            {active > 0 ? (
              <button type="button" className={s.stepBack} onClick={() => setActive(active - 1)}>
                <ArrowLeft size={15} aria-hidden="true" /> {km ? "ត្រឡប់ក្រោយ" : "Back"}
              </button>
            ) : (
              <span />
            )}
            {active < steps.length - 1 ? (
              <button type="button" className={s.stepNext} onClick={goNext}>
                {km ? "ជំហានបន្ទាប់" : "Next step"} <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className={s.stepNext} onClick={finish}>
                {km ? "រួចរាល់" : "Done"} <Check size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <p className="sr-only" role="status">
          {status ? `${status} ` : ""}
          {km
            ? `ជំហាន ${active + 1} ក្នុងចំណោម ${steps.length}: ${activeStep.title}។`
            : `Step ${active + 1} of ${steps.length}: ${activeStep.title}.`}
        </p>

        <p className={s.dialogFoot}>
          {km
            ? "ទំព័រនេះមិនអាចបើក Terminal ឬចុច Return ជំនួសអ្នកបានទេ។ browser មិនត្រូវបានអនុញ្ញាតឲ្យដំណើរការពាក្យបញ្ជាមូលដ្ឋានទេ។"
            : "This page cannot open Terminal or press Return for you. Browsers are not allowed to run local commands."}
        </p>
      </div>
    </div>
  );
}
