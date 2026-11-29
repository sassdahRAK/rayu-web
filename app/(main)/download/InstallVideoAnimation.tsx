"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import s from "./install-video.module.css";
import {
  Check,
  Terminal,
  Monitor,
  Apple,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { getCliInstallOption, type CliChannel, type CliOs } from "@/lib/cliInstallers";
import { INSTALL_OS_ORDER, INSTALL_OS_LABEL, type InstallOs } from "@/lib/installOs";

/**
 * Operating system target type for the CLI terminal simulation.
 */
export type OsType = CliOs;

/**
 * Props for InstallVideoAnimation component.
 * @property os The currently selected operating system (synced with parent page tab).
 * @property channel Selected release channel ("v3" Rust binary or "legacy" Node v2 CLI).
 * @property onSelectOs Callback triggered when the user switches OS within the video player header.
 */
interface InstallVideoAnimationProps {
  os: OsType;
  channel?: CliChannel;
  onSelectOs?: (os: OsType) => void;
}

/**
 * Total virtual duration in milliseconds for one complete video playback loop (14 seconds).
 */
const TOTAL_DURATION = 14000;

/**
 * Icon shown in the video header's OS switcher, one per install target.
 * Keyed by `InstallOs` so a missing OS is a compile error.
 */
const OS_ICON: Record<InstallOs, LucideIcon> = {
  macos: Apple,
  linux: Terminal,
  windows: Monitor,
};

/** Tooltip for each header switcher button, one per install target. */
const OS_TITLE: Record<InstallOs, string> = {
  macos: "Preview macOS installation",
  linux: "Preview Linux installation",
  windows: "Preview Windows installation",
};

/**
 * InstallVideoAnimation
 *
 * Clean, modern simulated terminal animation demonstrating installation and first launch
 * on macOS, Linux, and Windows.
 */
export default function InstallVideoAnimation({
  os,
  channel = "v3",
  onSelectOs,
}: InstallVideoAnimationProps) {
  // Playback state: auto-plays in a loop
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // Current virtual playhead timestamp in milliseconds (0 to TOTAL_DURATION)
  const [timeMs, setTimeMs] = useState<number>(0);

  // DOM ref to auto-scroll the terminal output as new lines are printed
  const screenRef = useRef<HTMLDivElement>(null);

  // Performance timer references for delta calculation across frames
  const lastTimeRef = useRef<number | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Respect prefers-reduced-motion: start paused for readers who asked for
  // less motion. Done after mount so the server and client markup match.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (query.matches) setIsPlaying(false);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setIsPlaying(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  // One-line install command tailored for the selected operating system & channel
  const fullCommand = getCliInstallOption(channel, os).cmd;
  const isLegacy = channel === "legacy";
  const versionLabel = isLegacy ? "v2.5.3 (Legacy)" : "v3.0.0";

  // Terminal prompt tailored to shell environment (PowerShell, Bash, or Zsh)
  const promptText =
    os === "windows"
      ? "PS C:\\Users\\Alex> "
      : os === "linux"
        ? "dev@ubuntu:~$ "
        : "alex@macbook ~ % ";

  // Window header title
  const termTitle =
    os === "windows"
      ? "Windows PowerShell — Administrator: No"
      : os === "linux"
        ? "dev@ubuntu: ~ (bash — 80×24)"
        : "Terminal — zsh — 80×24";

  /**
   * Virtual clock animation loop.
   */
  useEffect(() => {
    if (!isPlaying) {
      lastTimeRef.current = null;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const loop = (now: number) => {
      if (lastTimeRef.current !== null) {
        const delta = now - lastTimeRef.current;
        setTimeMs((prev) => {
          const next = prev + delta;
          if (next >= TOTAL_DURATION) {
            return 0; // seamless loop
          }
          return next;
        });
      }
      lastTimeRef.current = now;
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying]);

  /**
   * Auto-scroll the terminal window to keep the newest output visible.
   */
  useEffect(() => {
    if (screenRef.current) {
      screenRef.current.scrollTop = screenRef.current.scrollHeight;
    }
  }, [timeMs, os]);

  /**
   * Toggle between Play and Pause on click or Spacebar.
   */
  const togglePlay = () => setIsPlaying((p) => !p);

  /**
   * Keyboard accessibility: press Spacebar to toggle Play/Pause when focused.
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    }
  };

  // ── Keyframe Math Calculations ──

  // Stage 1 Typing: Types from 400ms to 2800ms
  const isCommandTyped = timeMs >= 2800;
  const typedCommand =
    timeMs < 400
      ? ""
      : isCommandTyped
        ? fullCommand
        : fullCommand.slice(
            0,
            Math.floor(((timeMs - 400) / 2400) * fullCommand.length),
          );

  // Stage 2 Progress Bar: Fills from 4000ms to 6400ms
  const showProgress = timeMs >= 3800;
  const progressRatio =
    timeMs < 4000
      ? 0.05
      : timeMs >= 6400
        ? 1
        : (timeMs - 4000) / 2400;
  const progressPercent = Math.min(100, Math.floor(progressRatio * 100));
  const totalMb = os === "windows" ? "20.3" : os === "linux" ? "21.9" : "18.4";
  const downloadedMb = (progressRatio * parseFloat(totalMb)).toFixed(1);

  // Stage 3 Launch Command: Types "rayu" from 8800ms to 9600ms
  const isSecondCommandTyped = timeMs >= 9600;
  const typedSecondCommand =
    timeMs < 8800
      ? ""
      : isSecondCommandTyped
        ? "rayu"
        : "rayu".slice(0, Math.floor(((timeMs - 8800) / 800) * 4));

  return (
    <div
      className={s.videoCard}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Rayu CLI installation preview"
    >
      {/* ── Top Window Bar / OS Switcher ── */}
      <div className={s.header}>
        <div className={s.windowControls}>
          {os === "macos" ? (
            <div className={s.dotsMac}>
              <span className={s.dotRed} />
              <span className={s.dotYellow} />
              <span className={s.dotGreen} />
            </div>
          ) : os === "windows" ? (
            <div className={s.winControls}>
              <span>─</span>
              <span>□</span>
              <span>✕</span>
            </div>
          ) : (
            <div className={s.dotsMac}>
              <span className={s.dotRed} style={{ background: "#e95420" }} />
              <span className={s.dotYellow} style={{ background: "#77216f" }} />
              <span className={s.dotGreen} style={{ background: "#5e2750" }} />
            </div>
          )}
          <span className={s.title}>
            <Image
              src="/rayu-mascot.png"
              alt="Rayucode"
              width={16}
              height={14}
              style={{ objectFit: "contain", verticalAlign: "middle" }}
            />
            {termTitle}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Animated recording badge */}
          <div className={s.recBadge}>
            <span className={s.recDot} />
            <span>Live Demo</span>
          </div>

          {/* Direct OS Switcher in video header (synced with page tab) */}
          <div className={s.osSwitch} role="tablist" aria-label="Target OS">
            {INSTALL_OS_ORDER.map((osId) => {
              const Icon = OS_ICON[osId];
              return (
                <button
                  key={osId}
                  type="button"
                  className={s.osBtn}
                  data-active={os === osId}
                  onClick={() => onSelectOs?.(osId)}
                  title={OS_TITLE[osId]}
                >
                  <Icon size={13} />
                  <span>{INSTALL_OS_LABEL[osId]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Terminal Screen / Video Surface ── */}
      <div
        className={s.screen}
        ref={screenRef}
        onClick={togglePlay}
        title="Click to play or pause"
      >
        {/* Step 1: Install Command Typing */}
        <div className={s.line}>
          <span className={os === "windows" ? s.promptWin : s.prompt}>
            {promptText}
          </span>
          <span className={s.cmdText}>{typedCommand}</span>
          {timeMs < 3000 && <span className={s.cursor} />}
        </div>

        {/* Step 2: Installer Execution, Progress Bar, & Verification */}
        {timeMs >= 3200 && (
          <>
            <div className={`${s.line} ${s.infoLog}`}>
              {os === "windows"
                ? ">> [1/4] Detecting architecture... Windows 11 x64 (PowerShell 7.4)"
                : os === "linux"
                  ? "-> [1/4] Detecting system... Linux x86_64 (glibc 2.35)"
                  : "-> [1/4] Detecting architecture... Apple Silicon (darwin-arm64)"}
            </div>

            <div className={`${s.line} ${s.infoLog}`}>
              {os === "windows"
                ? isLegacy
                  ? ">> [2/4] Downloading Rayu CLI Legacy v2.5.3 bundle..."
                  : ">> [2/4] Downloading RayuCode v3.0.0 native binary..."
                : isLegacy
                  ? "-> [2/4] Fetching legacy Node CLI release (v2.5.3)..."
                  : "-> [2/4] Fetching latest release (v3.0.0)..."}
            </div>

            {/* Dynamic visual download progress bar */}
            {showProgress && (
              <div className={s.progressWrap}>
                <div className={s.progressHeader}>
                  <span>
                    {isLegacy
                      ? `Downloading rayu-cli-2.5.3 (${os})`
                      : `Downloading rayu-${os === "windows" ? "windows-x86_64.exe" : os === "linux" ? "linux-x86_64.tar.gz" : "macos-aarch64.tar.gz"}`}
                  </span>
                  <span>
                    {downloadedMb} / {totalMb} MB ({progressPercent}%)
                  </span>
                </div>
                <div className={s.progressBarBg}>
                  <div
                    className={s.progressBarFill}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {timeMs >= 6600 && (
              <div className={`${s.line} ${s.infoLog}`}>
                {os === "windows"
                  ? isLegacy
                    ? ">> [3/4] Installing launcher to $env:USERPROFILE\\.rayu\\bin... OK"
                    : ">> [3/4] Verifying SHA-256 & installing to $env:LOCALAPPDATA\\rayu\\bin... OK"
                  : os === "linux"
                    ? isLegacy
                      ? "-> [3/4] Installing launcher (~/.rayu/bin/rayu)... OK"
                      : "-> [3/4] Verified SHA-256 & linked ~/.local/bin/rayu... OK"
                    : "-> [3/4] Verifying SHA-256 integrity checksum... OK"}
              </div>
            )}

            {timeMs >= 7300 && (
              <div className={`${s.line} ${s.infoLog}`}>
                {os === "windows"
                  ? isLegacy
                    ? ">> [4/4] Added %USERPROFILE%\\.rayu\\bin to User PATH... Done"
                    : ">> [4/4] Added %LOCALAPPDATA%\\rayu\\bin to User PATH... Done"
                  : os === "linux"
                    ? isLegacy
                      ? "-> [4/4] Added export PATH=\"$HOME/.rayu/bin:$PATH\" to ~/.bashrc... Done"
                      : "-> [4/4] Added export PATH=\"$HOME/.local/bin:$PATH\" to ~/.bashrc... Done"
                    : isLegacy
                      ? "-> [4/4] Added ~/.rayu/bin to PATH in ~/.zshrc... Done"
                      : "-> [4/4] Added ~/.local/bin to PATH in ~/.zshrc... Done"}
              </div>
            )}

            {timeMs >= 7900 && (
              <div className={`${s.line} ${s.successLog}`} style={{ marginTop: 6 }}>
                <Check size={16} strokeWidth={2.5} />
                <span>
                  {isLegacy
                    ? "Rayu CLI v2.5.3 (Legacy) installed successfully!"
                    : "RayuCode v3.0.0 installed successfully!"}
                </span>
              </div>
            )}
          </>
        )}

        {/* Step 3: Run Rayu & Launch Autonomous AI Agent */}
        {timeMs >= 8500 && (
          <div style={{ marginTop: 14 }}>
            <div className={s.line}>
              <span className={os === "windows" ? s.promptWin : s.prompt}>
                {promptText}
              </span>
              <span className={s.cmdText}>{typedSecondCommand}</span>
              {timeMs < 9800 && <span className={s.cursor} />}
            </div>

            {/* AI Agent welcome banner */}
            {timeMs >= 10200 && (
              <div className={s.agentBanner}>
                <div className={s.agentBannerHeader}>
                  <Image
                    src="/rayu-mascot.png"
                    alt="Rayucode"
                    width={22}
                    height={20}
                    className={s.bannerMascot}
                  />
                  <span>Rayucode — Autonomous AI Coding Assistant ({versionLabel})</span>
                </div>
                <div className={s.agentBannerItem}>
                  <Zap size={14} />
                  <span>
                    Authenticated as <strong>alex@rayucode.com</strong> (Active Session)
                  </span>
                </div>
                <div className={s.agentBannerItem}>
                  <Terminal size={14} />
                  <span>
                    Model: <strong>claude-3-7-sonnet</strong> · Type <code>/model</code> to switch
                  </span>
                </div>
                <div className={s.agentBannerItem}>
                  <Check size={14} />
                  <span>Workspace indexed: git repo ready</span>
                </div>
              </div>
            )}

            {/* Agent interactive prompt */}
            {timeMs >= 11800 && (
              <div className={s.readyPrompt}>
                rayu &gt; Ready to code. What are we building today?
                <span className={s.cursor} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Subtle 2px Bottom Progress Line ── */}
      <div
        className={s.progressLine}
        style={{ width: `${(timeMs / TOTAL_DURATION) * 100}%` }}
      />
    </div>
  );
}
