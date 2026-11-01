"use client";

import React, { useState, useEffect, useRef } from "react";
import s from "./vscode-video.module.css";
import {
  Play,
  Pause,
  RotateCcw,
  Check,
  Search,
  Files,
  GitBranch,
  Boxes,
  Settings,
  Sparkles,
  Zap,
  ExternalLink,
  Loader2,
  Code2,
} from "lucide-react";

/**
 * Total virtual duration in milliseconds for one complete video playback loop (14 seconds).
 */
const TOTAL_DURATION = 14000;

/**
 * VS Code installation video chapters:
 *  - 01. Search Extension (0s - 3.5s): Finding RayuCode in the Extensions Marketplace.
 *  - 02. One-Click Install (3.5s - 8.5s): Clicking install, activation, and sidebar icon appearance.
 *  - 03. AI Pair Programming (8.5s - 14.0s): Rayu AI copilot sidebar prompting and editor inline diffs.
 */
const CHAPTERS = [
  { id: "search", label: "01. Search Extension", startMs: 0 },
  { id: "install", label: "02. One-Click Install", startMs: 3500 },
  { id: "chat", label: "03. AI Pair Programming", startMs: 8500 },
];

/**
 * VSCodeVideoAnimation
 *
 * An interactive, simulated video walkthrough that visualizes how the Rayu extension
 * is installed, activated, and used inside Visual Studio Code.
 *
 * Highlights:
 * - Authentic VS Code UI: Activity Bar, Extensions Marketplace view, Editor tabs,
 *   Syntax-highlighted code editor with diff markers, and Status Bar.
 * - Dual Mode: Users can switch between "Marketplace (GUI)" and "Terminal CLI"
 *   (`code --install-extension RayuCode.rayucode`).
 * - Deterministic Video Engine: Powered by a virtual millisecond playhead (`timeMs`)
 *   for smooth scrub-seeking, speed adjustment, spacebar controls, and chapter jumping.
 */
export default function VSCodeVideoAnimation() {
  // Playback state: true = playing, false = paused
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // Playhead position in milliseconds (0 to TOTAL_DURATION)
  const [timeMs, setTimeMs] = useState<number>(0);

  // Speed multiplier: 1x, 1.5x, 2x
  const [speed, setSpeed] = useState<number>(1);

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

  // Demonstration mode: 'gui' (Marketplace UI) or 'cli' (integrated terminal command)
  const [mode, setMode] = useState<"gui" | "cli">("gui");

  // Performance timer references
  const lastTimeRef = useRef<number | null>(null);
  const animFrameRef = useRef<number | null>(null);

  /**
   * Identifies the current active chapter based on the playhead.
   */
  const currentChapter =
    timeMs >= 8500
      ? CHAPTERS[2]
      : timeMs >= 3500
        ? CHAPTERS[1]
        : CHAPTERS[0];

  /**
   * Educational narration text dynamically updated according to timeMs and mode.
   */
  const getCaption = () => {
    // Captions for CLI mode (code --install-extension)
    if (mode === "cli") {
      if (timeMs < 3500) {
        return "Step 1 of 3: Run 'code --install-extension RayuCode.rayucode' in your terminal.";
      }
      if (timeMs < 8500) {
        return "Step 2 of 3: VS Code fetches the extension package and compiles the local engine.";
      }
      return "Step 3 of 3: Extension activates in your editor tab and opens the Rayu AI copilot sidebar.";
    }

    // Captions for GUI Marketplace mode
    if (timeMs < 3500) {
      return "Step 1 of 3: Open Extensions (Cmd+Shift+X / Ctrl+Shift+X) and search for 'RayuCode'.";
    }
    if (timeMs < 8500) {
      return "Step 2 of 3: Click 'Install'. The Rayu autonomous engine installs in under 2 seconds.";
    }
    return "Step 3 of 3: Click the Rayu icon to chat, refactor files, and view inline diffs directly in VS Code.";
  };

  /**
   * Virtual animation clock loop driven by requestAnimationFrame.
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
          // Seamless loop back to 0 once duration is reached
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
   * Seek video by clicking along the timeline scrubber track.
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
   * Format milliseconds into mm:ss string.
   */
  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  /**
   * Spacebar keyboard shortcut for Play/Pause.
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    }
  };

  // ── Keyframe State Flags ──
  // Extension finished installing at 6500ms
  const isInstalled = timeMs >= 6500;

  // Installation spinner active between 3500ms and 6500ms
  const isInstalling = timeMs >= 3500 && timeMs < 6500;

  // AI chat sidebar and inline editor diffs active from 8500ms onwards
  const isChatActive = timeMs >= 8500;

  // Simulated search query typing in marketplace search box
  const searchText =
    timeMs < 500
      ? ""
      : timeMs < 2500
        ? "RayuCode".slice(0, Math.floor(((timeMs - 500) / 2000) * 8))
        : "RayuCode";

  return (
    <div
      className={s.videoCard}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Interactive VS Code installation video animation"
    >
      {/* ── Top Window Bar / Controls ── */}
      <div className={s.header}>
        <div className={s.windowControls}>
          <div className={s.dotsMac}>
            <span className={s.dotRed} />
            <span className={s.dotYellow} />
            <span className={s.dotGreen} />
          </div>
          <span className={s.title}>
            auth.ts — rayu-app — Visual Studio Code
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Animated Demo Badge */}
          <div className={s.recBadge}>
            <span className={s.recDot} />
            <span>VS Code Demo</span>
          </div>

          {/* Mode Switcher: GUI Marketplace vs Integrated Terminal CLI */}
          <div className={s.modeSwitch} role="tablist" aria-label="Install mode">
            <button
              type="button"
              className={s.modeBtn}
              data-active={mode === "gui"}
              onClick={() => setMode("gui")}
              title="Demonstrate installation via Extensions Marketplace"
            >
              <Boxes size={13} />
              <span>Marketplace</span>
            </button>
            <button
              type="button"
              className={s.modeBtn}
              data-active={mode === "cli"}
              onClick={() => setMode("cli")}
              title="Demonstrate installation via VS Code CLI command"
            >
              <Code2 size={13} />
              <span>Terminal CLI</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── VS Code Editor Interface Canvas ── */}
      <div
        className={s.editorBody}
        onClick={togglePlay}
        title="Click to play or pause"
      >
        {/* Activity Bar (Leftmost primary sidebar) */}
        <div className={s.activityBar}>
          <div className={s.actIcon}>
            <Files size={18} />
          </div>
          <div className={s.actIcon}>
            <Search size={18} />
          </div>
          <div className={s.actIcon}>
            <GitBranch size={18} />
          </div>
          <div className={s.actIcon} data-active={!isChatActive}>
            <Boxes size={18} />
          </div>

          {/* Rayu Icon in Activity Bar (lights up once installed) */}
          {isInstalled && (
            <div
              className={`${s.actIcon} ${s.actRayu}`}
              data-active={isChatActive}
              title="Rayu AI Assistant"
            >
              <Sparkles size={18} />
              <span className={s.actRayuBadge} />
            </div>
          )}

          <div className={s.actIcon} style={{ marginTop: "auto" }}>
            <Settings size={18} />
          </div>
        </div>

        {/* Primary Sidebar: Switches between Marketplace Search and Rayu AI Chat */}
        <div className={s.sidebar}>
          {!isChatActive ? (
            /* Stage 1 & 2: Marketplace Search and Extension Card */
            <>
              <div className={s.sidebarTitle}>Extensions: Marketplace</div>
              <div className={s.searchBox}>
                <Search size={13} />
                <span>{searchText}</span>
                {timeMs < 2500 && (
                  <span
                    style={{
                      display: "inline-block",
                      width: 1,
                      height: 12,
                      background: "#3dbd84",
                    }}
                  />
                )}
              </div>

              {timeMs >= 1500 && (
                <div className={s.extCard}>
                  <div className={s.extIconBox}>
                    <Sparkles size={18} />
                  </div>
                  <div className={s.extInfo}>
                    <div className={s.extName}>
                      <span>Rayu Code</span>
                      <Check size={12} style={{ color: "#3dbd84" }} />
                    </div>
                    <div className={s.extAuthor}>RayuCode.rayucode · v0.8.4</div>
                    <div className={s.extDesc}>
                      Autonomous AI coding assistant inside your editor tabs.
                    </div>
                    <div className={s.extBtnRow}>
                      {isInstalling ? (
                        <button type="button" className={s.installBtn} disabled>
                          <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />
                          <span>Installing...</span>
                        </button>
                      ) : isInstalled ? (
                        <span className={s.installedBadge}>
                          <Check size={11} />
                          <span>Installed</span>
                        </span>
                      ) : (
                        <button type="button" className={s.installBtn}>
                          Install
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Stage 3: Rayu AI Chat & Assistant Sidebar */
            <div className={s.chatSidebar}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: 6,
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#fff", fontWeight: 600 }}>
                  <Sparkles size={14} style={{ color: "#3dbd84" }} />
                  <span>Rayu Assistant</span>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    fontFamily: "var(--mono)",
                    background: "rgba(61,189,132,0.15)",
                    color: "#5fd19c",
                    padding: "2px 5px",
                    borderRadius: 4,
                  }}
                >
                  Claude 3.7
                </span>
              </div>

              {/* User Prompt */}
              <div className={s.chatBubbleUser}>
                Add rate limiting to token validation in auth.ts
              </div>

              {/* AI Agent Response */}
              {timeMs >= 10000 && (
                <div className={s.chatBubbleAI}>
                  <strong>
                    <Zap size={12} /> Rayu Agent
                  </strong>
                  <div>Analyzed <code>src/auth.ts</code>. Updated verifyToken() with Redis-backed rate limiter.</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Editor Pane (Main Area) */}
        <div className={s.editorPane}>
          {/* Editor Tab Bar */}
          <div className={s.tabBar}>
            <div className={s.tabItem}>
              <span className={s.tabTsBadge}>TS</span>
              <span>auth.ts</span>
            </div>
          </div>

          {/* Syntax-highlighted Code Area with Inline AI Diffs */}
          <div className={s.codeArea}>
            <div className={s.codeRow}>
              <span className={s.lineNum}>1</span>
              <span className={s.codeText}>
                <span className={s.kwd}>import</span> &#123; redis &#125; <span className={s.kwd}>from</span> <span className={s.str}>&quot;../lib/redis&quot;</span>;
              </span>
            </div>
            <div className={s.codeRow}>
              <span className={s.lineNum}>2</span>
              <span className={s.codeText}>
                <span className={s.kwd}>import</span> &#123; jwt &#125; <span className={s.kwd}>from</span> <span className={s.str}>&quot;jsonwebtoken&quot;</span>;
              </span>
            </div>
            <div className={s.codeRow}>
              <span className={s.lineNum}>3</span>
              <span className={s.codeText}>&nbsp;</span>
            </div>
            <div className={s.codeRow}>
              <span className={s.lineNum}>4</span>
              <span className={s.codeText}>
                <span className={s.kwd}>export async function</span> <span className={s.fn}>verifyAuth</span>(req: Request) &#123;
              </span>
            </div>
            <div className={s.codeRow}>
              <span className={s.lineNum}>5</span>
              <span className={s.codeText}>
                &nbsp;&nbsp;<span className={s.kwd}>const</span> token = req.headers.get(<span className={s.str}>&quot;authorization&quot;</span>);
              </span>
            </div>

            {/* Stage 3: Live Diff Highlighting (Red deletion + Green insertion) */}
            {isChatActive ? (
              <>
                <div className={s.codeRow}>
                  <span className={s.lineNum}>6</span>
                  <span className={`${s.codeText} ${s.diffDel}`}>
                    -&nbsp;&nbsp;return jwt.verify(token, process.env.SECRET);
                  </span>
                </div>
                <div className={s.codeRow}>
                  <span className={s.lineNum}>7</span>
                  <span className={`${s.codeText} ${s.diffAdd}`}>
                    +&nbsp;&nbsp;await rateLimit(req.ip, 60); <span className={s.cmt}>{"// 60 req/min"}</span>
                  </span>
                </div>
                <div className={s.codeRow}>
                  <span className={s.lineNum}>8</span>
                  <span className={`${s.codeText} ${s.diffAdd}`}>
                    +&nbsp;&nbsp;return jwt.verify(token, process.env.SECRET);
                  </span>
                </div>
              </>
            ) : (
              <div className={s.codeRow}>
                <span className={s.lineNum}>6</span>
                <span className={s.codeText}>
                  &nbsp;&nbsp;<span className={s.kwd}>return</span> jwt.verify(token, process.env.SECRET);
                </span>
              </div>
            )}

            <div className={s.codeRow}>
              <span className={s.lineNum}>{isChatActive ? "9" : "7"}</span>
              <span className={s.codeText}>&#125;</span>
            </div>
          </div>

          {/* Integrated Terminal Drawer Overlay (displayed when CLI mode is selected) */}
          {mode === "cli" && (
            <div className={s.termOverlay}>
              <div style={{ color: "rgba(255,255,255,0.4)", marginBottom: 4 }}>
                TERMINAL · zsh / powershell
              </div>
              <div>
                <span style={{ color: "#60a5fa" }}>PS C:\Users\Alex\rayu-app&gt; </span>
                <span>
                  {timeMs < 3000
                    ? "code --install-extension RayuCode.rayucode".slice(
                        0,
                        Math.floor((timeMs / 3000) * 44),
                      )
                    : "code --install-extension RayuCode.rayucode"}
                </span>
              </div>
              {timeMs >= 3500 && (
                <div style={{ color: "#9ca3af", marginTop: 4 }}>
                  Installing extensions on Visual Studio Code...
                </div>
              )}
              {timeMs >= 6500 && (
                <div style={{ color: "#34d399", marginTop: 2 }}>
                  ✓ Extension &apos;RayuCode.rayucode&apos; v0.8.4 was successfully installed!
                </div>
              )}
            </div>
          )}

          {/* Status Bar */}
          <div className={s.statusBar}>
            <div className={s.statusLeft}>
              <span className={s.statusItem}>
                <GitBranch size={11} /> main*
              </span>
              <span className={s.statusItem}>0 errors</span>
            </div>
            <div className={s.statusRight}>
              <span>Ln 6, Col 12</span>
              <span>UTF-8</span>
              <span>TypeScript</span>
              {isInstalled && (
                <span className={`${s.statusItem} ${s.rayuLiveBadge}`}>
                  <Sparkles size={11} /> Rayu: Ready
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center Frosted Play/Pause Overlay */}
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
        {/* Scrubber Timeline Track */}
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

          {/* Right: Speed Multiplier & Action Link */}
          <div className={s.rightControls}>
            <button
              type="button"
              className={s.speedBtn}
              onClick={cycleSpeed}
              title="Toggle playback speed"
            >
              {speed}x
            </button>

            <a
              href="vscode:extension/RayuCode.rayucode"
              className={s.actionBtn}
              title="Open in your local VS Code"
            >
              <span>Install in VS Code</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
