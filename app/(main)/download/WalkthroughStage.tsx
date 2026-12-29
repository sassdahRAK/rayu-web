"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { getCliInstallOption, type CliChannel } from "@/lib/cliInstallers";
import { PRODUCTS, type ProductId } from "@/lib/installProducts";
import type { InstallOs } from "@/lib/installOs";
import { useRelayLang } from "../components/relayLang";
import s from "./download.module.css";

/**
 * The install walkthrough on `/download`.
 *
 * It replays the real install commands for the selected surface, OS and CLI
 * channel as a short, one-shot sequence on a graphite stage. Nothing runs here
 * and no output is simulated: every line is a command from lib/installers or an
 * instruction from the docs. It never starts by itself, pauses on request, and
 * under reduced motion a press of Play shows the final frame at once.
 */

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
  const [playing, setPlaying] = useState(false);

  // A new surface, OS or channel starts from the first step and stops playback.
  useEffect(() => {
    setPlaying(false);
    setActive(0);
  }, [product, os, channel]);

  // One-shot advance: each step holds for 1.1s, then playback stops at the last.
  useEffect(() => {
    if (!playing) return;
    if (active >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setActive((i) => Math.min(i + 1, steps.length - 1));
    }, 1100);
    return () => clearTimeout(timer);
  }, [playing, active, steps.length]);

  const last = steps.length - 1;

  function handlePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    const reduce =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setActive(last);
      setPlaying(false);
      return;
    }
    if (active >= last) setActive(0);
    setPlaying(true);
  }

  const playLabel = playing
    ? km
      ? "ផ្អាក"
      : "Pause"
    : active >= last
      ? km
        ? "ចាក់ម្តងទៀត"
        : "Replay"
      : active > 0
        ? km
          ? "បន្ត"
          : "Continue"
        : km
          ? "ចាក់ការណែនាំ"
          : "Play walkthrough";

  return (
    <div className={s.stage}>
      <div className={s.stageBar}>
        <span className={s.stageMeta}>
          {km
            ? "ការណែនាំជាឧទាហរណ៍។ មានតែពាក្យបញ្ជាប៉ុណ្ណោះ — គ្មានអ្វីដំណើរការនៅលើទំព័រនេះទេ។"
            : "Illustrative walkthrough. Commands only — nothing runs on this page."}
        </span>
        <button
          type="button"
          className={s.stagePlay}
          onClick={handlePlay}
          aria-pressed={playing}
          aria-label={
            playing
              ? km
                ? "ផ្អាកការណែនាំ"
                : "Pause walkthrough"
              : km
                ? `${playLabel} (${steps.length} ជំហាន)`
                : `${playLabel} (${steps.length} steps)`
          }
        >
          {playing ? (
            <Pause size={14} aria-hidden="true" />
          ) : active >= last ? (
            <RotateCcw size={14} aria-hidden="true" />
          ) : (
            <Play size={14} aria-hidden="true" />
          )}
          {playLabel}
        </button>
      </div>

      <ol className={s.stageList}>
        {steps.map((step, i) => {
          const state = i < active ? "done" : i === active ? "current" : "idle";
          return (
            <li key={step.title} className={s.stageItem} data-state={state}>
              <button
                type="button"
                className={s.stageStep}
                aria-current={i === active ? "step" : undefined}
                onClick={() => {
                  setPlaying(false);
                  setActive(i);
                }}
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

      <p className="sr-only" role="status">
        {playing ? (km ? "កំពុងចាក់។ " : "Playing. ") : ""}
        {km
          ? `ជំហាន ${active + 1} ក្នុងចំណោម ${steps.length}: ${steps[active].title}។`
          : `Step ${active + 1} of ${steps.length}: ${steps[active].title}.`}
        {active === last ? (km ? " ការណែនាំបានបញ្ចប់។" : " Walkthrough complete.") : ""}
      </p>
    </div>
  );
}
