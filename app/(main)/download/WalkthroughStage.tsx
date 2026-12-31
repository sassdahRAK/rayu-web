"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
} from "react";
import { Check, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { getCliInstallOption, type CliChannel } from "@/lib/cliInstallers";
import { PRODUCTS, type ProductId } from "@/lib/installProducts";
import type { InstallOs } from "@/lib/installOs";
import { useRelayLang } from "../components/relayLang";
import s from "./download.module.css";

/**
 * The install walkthrough on `/download`.
 *
 * It replays the real install commands for the selected surface, OS and CLI
 * channel as a short sequence on a graphite stage. Nothing runs here and no
 * output is simulated: every line is a command from lib/installers or an
 * instruction from the docs.
 *
 * Auto-advance moves to the next step every 6s and draws the wait as a thin
 * transform-only progress line. It pauses on hover, focus-within, a hidden
 * tab and whenever the stage scrolls off-screen, has its own pause button
 * (WCAG 2.2.2), and is turned off entirely under reduced motion — the
 * previous/next buttons keep working there, as do the step buttons.
 */

/** Time one step stays on stage before the next one takes over. */
const AUTO_MS = 6000;

type WalkthroughProduct = Exclude<ProductId, "studio">;

interface WalkthroughStep {
  title: string;
  detail: string;
  code?: string;
}

function buildSteps(
  product: WalkthroughProduct,
  os: InstallOs,
  channel: CliChannel,
  km: boolean,
): WalkthroughStep[] {
  if (product === "cli") {
    return [
      {
        title: km ? "ដំណើរការកម្មវិធីដំឡើង" : "Run the installer",
        detail:
          km
            ? "បិទភ្ជាប់វាក្នុង terminal ហើយចុច Return។ ស្គ្រីបផ្ទៀងផ្ទាត់ checksum SHA-256 មុនពេលដំឡើង។"
            : "Paste it into your terminal and press Return. The script verifies the SHA-256 checksum before installing.",
        code: getCliInstallOption(channel, os).cmd,
      },
      {
        title: km ? "បញ្ជាក់ binary" : "Confirm the binary",
        detail: km
          ? "បើក terminal ថ្មីដើម្បីឲ្យ PATH ផ្ទុកឡើងវិញ បន្ទាប់មកពិនិត្យកំណែ។"
          : "Open a new terminal so PATH reloads, then check the version.",
        code: "rayu version",
      },
      {
        title: km ? "ចូលគណនី" : "Sign in",
        detail:
          km
            ? "ចាប់ផ្តើម rayu ក្នុងថតគម្រោង ហើយជ្រើស Sign in។ browser បើកសម្រាប់ការអនុម័ត ឬអ្នកអាចកំណត់ RAYU_API_KEY។"
            : "Start rayu in a project folder and choose Sign in. Your browser opens for approval, or you can set RAYU_API_KEY.",
        code: "rayu",
      },
      {
        title: km ? "ជ្រើសម៉ូដែល" : "Pick a model",
        detail:
          km
            ? "ជ្រើសម៉ូដែលសម្រាប់ការងារចម្បងដោយប្រើ /model។ ម៉ូដែលដែល Rayu បម្រើនីមួយៗមានអត្រាឥណទានរៀងៗខ្លួន។"
            : "Choose the model for the main work with /model. Every hosted model has its own credit rate.",
        code: "/model",
      },
    ];
  }

  if (product === "desktop") {
    return [
      {
        title: km ? "ដំណើរការកម្មវិធីដំឡើង" : "Run the installer",
        detail:
          km
            ? "បិទភ្ជាប់វាក្នុង terminal ហើយចុច Return។ កម្មវិធីដំឡើងផ្ទៀងផ្ទាត់ SHA-256 មុនពេលដំឡើង។"
            : "Paste it into your terminal and press Return. The installer verifies SHA-256 before installing.",
        code: PRODUCTS.desktop.byOs[os].cmd,
      },
      {
        title: km ? "បើក RayuCode" : "Open RayuCode",
        detail:
          os === "macos"
            ? km
              ? "កម្មវិធីដំឡើងបន្ថែម RayuCode ទៅថត Applications របស់អ្នក។ បើកវាពីទីនោះ។"
              : "The installer adds RayuCode to your Applications folder. Open it from there."
            : os === "linux"
              ? km
                ? "បើក RayuCode ពីម៉ឺនុយកម្មវិធីរបស់អ្នក។ កម្មវិធីដំឡើងបន្ថែម desktop entry។"
                : "Launch RayuCode from your app menu. The installer adds a desktop entry."
              : km
                ? "បើក RayuCode ពីម៉ឺនុយ Start បន្ទាប់ពីកម្មវិធីដំឡើងបញ្ចប់។"
                : "Open RayuCode from the Start menu after the installer finishes.",
      },
      {
        title: km ? "ចូលគណនី" : "Sign in",
        detail:
          km
            ? "ចូលគណនីពីអេក្រង់ស្វាគមន៍ ឬ Settings \u2192 Account & Usage។ Desktop រក្សាការចូលគណនីរៀងៗខ្លួន ដាច់ដោយឡែកពី CLI។"
            : "Sign in from the welcome screen or Settings \u2192 Account & Usage. Desktop keeps its own sign-in, separate from the CLI.",
      },
      {
        title: km ? "ជ្រើសម៉ូដែល" : "Pick a model",
        detail: km
          ? "ជ្រើសម៉ូដែលសម្រាប់ការងារចម្បង។ ម៉ូដែលដែល Rayu បម្រើនីមួយៗមានអត្រាឥណទានរៀងៗខ្លួន។"
          : "Choose a model for the main work. Every hosted model has its own credit rate.",
      },
    ];
  }

  return [
    {
      title: km ? "ដំឡើងផ្នែកបន្ថែម" : "Install the extension",
      detail: km
        ? "ដំណើរការពាក្យបញ្ជាក្នុង terminal របស់អ្នក ឬប្រើ Install in VS Code នៅលើទំព័រនេះ។"
        : "Run the command in your terminal, or use Install in VS Code on this page.",
      code: PRODUCTS.vscode.installCommand,
    },
    {
      title: km ? "បើក RayuCode" : "Open RayuCode",
      detail:
        km
          ? "ដំណើរការ \u201cRayuCode: Open RayuCode\u201d ពី Command Palette ឬចុច Cmd+Alt+R (Ctrl+Alt+R លើ Windows និង Linux)។"
          : "Run \u201cRayuCode: Open RayuCode\u201d from the Command Palette, or press Cmd+Alt+R (Ctrl+Alt+R on Windows and Linux).",
    },
    {
      title: km ? "ចូលគណនី" : "Sign in",
      detail:
        km
          ? "ចូលគណនីតាមរយៈអ្នកផ្តល់ការផ្ទៀងផ្ទាត់ Rayu ដែលមានក្នុង VS Code។ ផ្នែកបន្ថែមចូលគណនីដាច់ដោយឡែកពី CLI និង Desktop។"
          : "Sign in through VS Code\u2019s built-in Rayu authentication provider. The extension signs in separately from the CLI and Desktop.",
    },
    {
      title: km ? "ជ្រើសម៉ូដែល" : "Pick a model",
      detail: km
        ? "ជ្រើសម៉ូដែលសម្រាប់ការងារចម្បង។ ម៉ូដែលដែល Rayu បម្រើនីមួយៗមានអត្រាឥណទានរៀងៗខ្លួន។"
        : "Choose a model for the main work. Every hosted model has its own credit rate.",
    },
  ];
}

interface WalkthroughStageProps {
  product: WalkthroughProduct;
  os: InstallOs;
  channel?: CliChannel;
}

export default function WalkthroughStage({ product, os, channel = "v3" }: WalkthroughStageProps) {
  const [lang] = useRelayLang();
  const km = lang === "km";
  const steps = useMemo(() => buildSteps(product, os, channel, km), [product, os, channel, km]);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const elapsedRef = useRef(0);
  const startedRef = useRef<number | null>(null);

  /** Manual move restarts the 6s cycle from zero. */
  const show = useCallback(
    (next: number) => {
      elapsedRef.current = 0;
      startedRef.current = null;
      setActive(((next % steps.length) + steps.length) % steps.length);
    },
    [steps.length],
  );

  // A new surface, OS or channel starts from the first step.
  useEffect(() => {
    elapsedRef.current = 0;
    startedRef.current = null;
    setActive(0);
  }, [product, os, channel]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.25 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const paused = !playing || hovering || focusWithin || hidden || reduced || !inView;

  // Auto-advance: the JS timer and the CSS progress line share one paused flag
  // and keep the elapsed time, so resuming continues where the line froze.
  useEffect(() => {
    if (paused) {
      if (startedRef.current !== null) {
        elapsedRef.current = Math.min(
          AUTO_MS,
          elapsedRef.current + performance.now() - startedRef.current,
        );
        startedRef.current = null;
      }
      return;
    }
    startedRef.current = performance.now();
    const remaining = Math.max(250, AUTO_MS - elapsedRef.current);
    const timer = window.setTimeout(() => {
      elapsedRef.current = 0;
      startedRef.current = null;
      setActive((index) => (index + 1) % steps.length);
    }, remaining);
    return () => {
      window.clearTimeout(timer);
      if (startedRef.current !== null) {
        elapsedRef.current = Math.min(
          AUTO_MS,
          elapsedRef.current + performance.now() - startedRef.current,
        );
        startedRef.current = null;
      }
    };
  }, [paused, active, steps.length]);

  const onPointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") setHovering(true);
  };

  const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") setHovering(false);
  };

  const onFocus = () => setFocusWithin(true);

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusWithin(false);
  };

  return (
    <div
      ref={stageRef}
      className={s.stage}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <div className={s.stageBar}>
        <span className={s.stageMeta}>
          {km
            ? "ការណែនាំជាឧទាហរណ៍។ មានតែពាក្យបញ្ជាប៉ុណ្ណោះ — គ្មានអ្វីដំណើរការនៅលើទំព័រនេះទេ។"
            : "Illustrative walkthrough. Commands only — nothing runs on this page."}
        </span>
        <div className={s.stageControls}>
          <span className={s.stageCount} aria-hidden="true">
            {active + 1} / {steps.length}
          </span>
          <button
            type="button"
            className={s.stageNav}
            data-action="prev"
            onClick={() => show(active - 1)}
            aria-label={km ? "ជំហានមុន" : "Previous step"}
          >
            <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          {!reduced && (
            <button
              type="button"
              className={s.stageNav}
              data-action="play-pause"
              onClick={() => setPlaying((value) => !value)}
              aria-label={
                playing
                  ? km
                    ? "ផ្អាកការបង្ហាញជំហាន"
                    : "Pause auto-advance"
                  : km
                    ? "បន្តការបង្ហាញជំហាន"
                    : "Start auto-advance"
              }
            >
              {playing ? (
                <Pause size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Play size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          )}
          <button
            type="button"
            className={s.stageNav}
            data-action="next"
            onClick={() => show(active + 1)}
            aria-label={km ? "ជំហានបន្ទាប់" : "Next step"}
          >
            <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>

      {!reduced && (
        <div className={s.stageTrack} aria-hidden="true">
          <span
            key={active}
            className={s.stageFill}
            style={
              {
                "--auto-ms": `${AUTO_MS}ms`,
                animationPlayState: paused ? "paused" : "running",
              } as CSSProperties
            }
          />
        </div>
      )}

      <ol className={s.stageList}>
        {steps.map((step, i) => {
          const state = i < active ? "done" : i === active ? "current" : "idle";
          return (
            <li key={step.title} className={s.stageItem} data-state={state}>
              <button
                type="button"
                className={s.stageStep}
                aria-current={i === active ? "step" : undefined}
                onClick={() => show(i)}
              >
                <span className={s.stageNode} aria-hidden="true">
                  {i < active ? <Check size={14} strokeWidth={2.5} /> : i + 1}
                </span>
                <span className={s.stageBody}>
                  <span className={s.stageTitle}>{step.title}</span>
                  <span className={s.stageDetail}>{step.detail}</span>
                  {step.code && <code className={s.stageCode}>{step.code}</code>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <p className="sr-only" role="status" aria-live={paused ? "polite" : "off"}>
        {km
          ? `ជំហាន ${active + 1} ក្នុងចំណោម ${steps.length}: ${steps[active].title}។`
          : `Step ${active + 1} of ${steps.length}: ${steps[active].title}.`}
      </p>
    </div>
  );
}
