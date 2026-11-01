"use client";

import React, { useState, useEffect, useRef } from "react";
import s from "./install-video.module.css";
import {
  Play,
  Pause,
  RotateCcw,
  Check,
  Copy,
  Terminal,
  Monitor,
  Apple,
  Sparkles,
  Zap,
} from "lucide-react";

/**
 * Operating system target type for the CLI terminal simulation.
 */
export type OsType = "macos" | "linux" | "windows";

/**
 * Props for InstallVideoAnimation component.
 * @property os The currently selected operating system (synced with parent page tab).
 * @property onSelectOs Callback triggered when the user switches OS within the video player header.
 */
interface InstallVideoAnimationProps {
  os: OsType;
  onSelectOs?: (os: OsType) => void;
}

/**
 * Total virtual duration in milliseconds for one complete video playback loop (14 seconds).
 */
const TOTAL_DURATION = 14000;

/**
 * Video chapter checkpoints allowing rapid seeking to key installation milestones:
 *  - 01. Run Command (0s - 3.2s): Opening terminal and typing the install script.
 *  - 02. Auto Install (3.2s - 8.5s): Binary download, checksum verification, and PATH config.
 *  - 03. Launch AI Agent (8.5s - 14.0s): First launch of 'rayu' and AI greeting.
 */
const CHAPTERS = [
  { id: "cmd", label: "01. Run Command", startMs: 0 },
  { id: "install", label: "02. Auto Install", startMs: 3200 },
  { id: "launch", label: "03. Launch AI Agent", startMs: 8500 },
];

/**
 * InstallVideoAnimation
 *
 * An interactive, simulated video player that visually teaches developers how to install
 * and start Rayu AI on macOS, Linux, and Windows.
 *
 * Architecture:
 * - Deterministic Virtual Clock: State is driven by `timeMs` (0 to 14,000 ms) via
 *   `requestAnimationFrame`. This guarantees that seeking/scrubbing, speed multipliers,
 *   play/pause, and replaying remain perfectly in sync without race conditions.
 * - Platform Shell Simulation: Matches authentic terminal headers, prompt syntax,
 *   file system paths, and command scripts for each OS.
 */
export default function InstallVideoAnimation({
  os,
  onSelectOs,
}: InstallVideoAnimationProps) {
  // Playback state: true = playing, false = paused
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // Current virtual playhead timestamp in milliseconds (0 to TOTAL_DURATION)
  const [timeMs, setTimeMs] = useState<number>(0);

  // Playback speed multiplier (1x, 1.5x, 2x)
  const [speed, setSpeed] = useState<number>(1);

  // Feedback state for the copy command button
  const [copied, setCopied] = useState<boolean>(false);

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

  // DOM ref to auto-scroll the terminal output as new lines are printed
  const screenRef = useRef<HTMLDivElement>(null);

  // Performance timer references for delta calculation across frames
  const lastTimeRef = useRef<number | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // One-line install command tailored for the selected operating system
  const fullCommand =
    os === "windows"
      ? "irm https://rayucode.com/install.ps1 | iex"
      : "curl -fsSL https://rayucode.com/install | bash";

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
   * Generates educational narration subtitles based on the active timestamp and OS.
   */
  const getCaption = () => {
    // Stage 1: Pasting and executing the install script
    if (timeMs < 3200) {
      if (os === "windows")
        return "Step 1 of 3: Open PowerShell (no admin rights needed) and run the install command.";
      if (os === "linux")
        return "Step 1 of 3: Open your favorite Linux terminal (Bash/Zsh) and execute the one-liner.";
      return "Step 1 of 3: Open Terminal (zsh) and execute the curl command to download Rayu.";
    }
    // Stage 2: Background download, checksum verification, and environment setup
    if (timeMs < 8500) {
      if (os === "windows")
        return "Step 2 of 3: Package is automatically extracted to $env:USERPROFILE\\.rayu\\bin and PATH is updated.";
      if (os === "linux")
        return "Step 2 of 3: Standalone binary is placed in ~/.rayu/bin and exported to ~/.bashrc.";
      return "Step 2 of 3: Native Darwin binary downloaded, SHA-256 verified, and added to ~/.zshrc.";
    }
    // Stage 3: Launching the AI agent session
    if (os === "windows")
      return "Step 3 of 3: Run 'rayu' to launch the autonomous AI agent, choose models, and pair program.";
    if (os === "linux")
      return "Step 3 of 3: Run 'rayu' in any repository to immediately orchestrate agentic coding.";
    return "Step 3 of 3: Run 'rayu' to authenticate and start coding with Claude 3.7 Sonnet, GPT-4o, or DeepSeek.";
  };

  /**
   * Identifies the current active chapter based on the playhead position.
   */
  const currentChapter =
    timeMs >= 8500
      ? CHAPTERS[2]
      : timeMs >= 3200
        ? CHAPTERS[1]
        : CHAPTERS[0];

  /**
   * Virtual clock animation loop.
   * Increments `timeMs` smoothly using `requestAnimationFrame` multiplied by playback speed.
   */
  useEffect(() => {
    if (!isPlaying) {
      lastTimeRef.current = null;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const loop = (now: number) => {
      if (lastTimeRef.current !== null) {
        const delta = (now - lastTimeRef.current) * speed;
        setTimeMs((prev) => {
          const next = prev + delta;
          // Loop seamlessly once the video finishes
          if (next >= TOTAL_DURATION) {
            return 0;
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
  }, [isPlaying, speed]);

  /**
   * Auto-scroll the terminal window to keep the newest output visible.
   */
  useEffect(() => {
    if (screenRef.current) {
      screenRef.current.scrollTop = screenRef.current.scrollHeight;
    }
  }, [timeMs, os]);

  /**
   * Toggle between Play and Pause.
   */
  const togglePlay = () => setIsPlaying((p) => !p);

  /**
   * Restart video from beginning (timeMs = 0).
   */
  const replay = () => {
    setTimeMs(0);
    setIsPlaying(true);
  };

  /**
   * Jump directly to a chapter's starting timestamp.
   */
  const seekToChapter = (startMs: number) => {
    setTimeMs(startMs);
    setIsPlaying(true);
  };

  /**
   * Handles user seeking by clicking on the progress scrubber bar.
   */
  const handleScrubberClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    setTimeMs(ratio * TOTAL_DURATION);
  };

  /**
   * Cycle playback speed: 1x -> 1.5x -> 2x -> 1x.
   */
  const cycleSpeed = () => {
    setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1));
  };

  /**
   * Copy the installation command to the clipboard and show temporary feedback.
   */
  const copyCommand = () => {
    navigator.clipboard.writeText(fullCommand).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  /**
   * Formats a millisecond value into mm:ss for display on the video player timer.
   */
  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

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
      aria-label="Interactive installation video animation"
    >
      {/* ── Top Window Bar / OS Switcher ── */}
      <div className={s.header}>
        <div className={s.windowControls}>
          {/* OS-specific window control buttons */}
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
          <span className={s.title}>{termTitle}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Animated recording badge */}
          <div className={s.recBadge}>
            <span className={s.recDot} />
            <span>Interactive Demo</span>
          </div>

          {/* Direct OS Switcher in video header (synced with page tab) */}
          <div className={s.osSwitch} role="tablist" aria-label="Target OS">
            <button
              type="button"
              className={s.osBtn}
              data-active={os === "macos"}
              onClick={() => onSelectOs?.("macos")}
              title="Preview macOS installation"
            >
              <Apple size={13} />
              <span>macOS</span>
            </button>
            <button
              type="button"
              className={s.osBtn}
              data-active={os === "linux"}
              onClick={() => onSelectOs?.("linux")}
              title="Preview Linux installation"
            >
              <Terminal size={13} />
              <span>Linux</span>
            </button>
            <button
              type="button"
              className={s.osBtn}
              data-active={os === "windows"}
              onClick={() => onSelectOs?.("windows")}
              title="Preview Windows installation"
            >
              <Monitor size={13} />
              <span>Windows</span>
            </button>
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
                ? ">> [2/4] Downloading Rayu CLI package..."
                : "-> [2/4] Fetching latest release (v0.8.4)..."}
            </div>

            {/* Dynamic visual download progress bar */}
            {showProgress && (
              <div className={s.progressWrap}>
                <div className={s.progressHeader}>
                  <span>
                    Downloading rayu-{os === "windows" ? "win-x64.zip" : os === "linux" ? "linux-x64.tar.gz" : "darwin-arm64.tar.gz"}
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
                  ? ">> [3/4] Extracting binary to $env:USERPROFILE\\.rayu\\bin... OK"
                  : os === "linux"
                    ? "-> [3/4] Setting execution permissions (chmod +x ~/.rayu/bin/rayu)... OK"
                    : "-> [3/4] Verifying SHA-256 integrity checksum... OK"}
              </div>
            )}

            {timeMs >= 7300 && (
              <div className={`${s.line} ${s.infoLog}`}>
                {os === "windows"
                  ? ">> [4/4] Appended .rayu\\bin to User Environment PATH... Done"
                  : os === "linux"
                    ? "-> [4/4] Added export PATH=\"$HOME/.rayu/bin:$PATH\" to ~/.bashrc... Done"
                    : "-> [4/4] Added ~/.rayu/bin to PATH in ~/.zshrc... Done"}
              </div>
            )}

            {timeMs >= 7900 && (
              <div className={`${s.line} ${s.successLog}`} style={{ marginTop: 6 }}>
                <Check size={16} strokeWidth={2.5} />
                <span>Rayu CLI v0.8.4 installed successfully!</span>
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
                  <Sparkles size={16} />
                  <span>Rayu Code — Autonomous AI Coding Assistant (v0.8.4)</span>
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

        {/* Frosted Play Overlay when Paused */}
        {!isPlaying && (
          <div className={s.screenOverlay}>
            <div className={s.bigPlayCircle}>
              <Play size={26} style={{ marginLeft: 3 }} />
            </div>
            <div className={s.pausedHint}>Click or press Space to resume</div>
          </div>
        )}
      </div>

      {/* ── Subtitle / Narration Caption Bar ── */}
      <div className={s.captionBar}>
        <span className={s.captionBadge}>
          <Sparkles size={12} />
          {currentChapter.label}
        </span>
        <span className={s.captionText}>{getCaption()}</span>
      </div>

      {/* ── Controls Panel ── */}
      <div className={s.controlsPanel}>
        {/* Scrubber / Progress Track */}
        <div
          className={s.scrubberContainer}
          onClick={handleScrubberClick}
          role="slider"
          aria-label="Video scrubber"
          aria-valuemin={0}
          aria-valuemax={TOTAL_DURATION}
          aria-valuenow={timeMs}
        >
          <div className={s.scrubberTrack}>
            <div
              className={s.scrubberProgress}
              style={{ width: `${(timeMs / TOTAL_DURATION) * 100}%` }}
            >
              <div className={s.scrubberThumb} />
            </div>

            {/* Chapter checkpoint ticks on timeline */}
            {CHAPTERS.map((ch) => (
              <div
                key={ch.id}
                className={s.chapterTick}
                style={{ left: `${(ch.startMs / TOTAL_DURATION) * 100}%` }}
                title={ch.label}
              />
            ))}
          </div>
        </div>

        {/* Bottom Controls Row */}
        <div className={s.controlsRow}>
          {/* Left: Play/Pause/Replay and Timer */}
          <div className={s.leftControls}>
            <button
              type="button"
              className={s.playBtn}
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause video" : "Play video"}
              title={isPlaying ? "Pause (Space)" : "Play (Space)"}
            >
              {isPlaying ? <Pause size={15} /> : <Play size={15} style={{ marginLeft: 2 }} />}
            </button>

            <button
              type="button"
              className={s.playBtn}
              onClick={replay}
              aria-label="Replay animation"
              title="Replay from beginning"
            >
              <RotateCcw size={14} />
            </button>

            <div className={s.timeDisplay}>
              <span className={s.timeNow}>{formatTime(timeMs)}</span> /{" "}
              {formatTime(TOTAL_DURATION)}
            </div>
          </div>

          {/* Center: Chapter Jump Buttons */}
          <div className={s.chapterButtons}>
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={s.chapterBtn}
                data-active={currentChapter.id === ch.id}
                onClick={() => seekToChapter(ch.startMs)}
              >
                {ch.label}
              </button>
            ))}
          </div>

          {/* Right: Speed & Copy Command */}
          <div className={s.rightControls}>
            <button
              type="button"
              className={s.speedBtn}
              onClick={cycleSpeed}
              title="Toggle playback speed"
            >
              {speed}x
            </button>

            <button
              type="button"
              className={s.copyCommandBtn}
              data-copied={copied}
              onClick={copyCommand}
              title="Copy this install command"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? "Copied!" : "Copy command"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
