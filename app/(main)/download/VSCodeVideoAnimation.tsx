"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import s from "./vscode-video.module.css";
import {
  Play,
  Check,
  Search,
  Files,
  GitBranch,
  Settings,
  Sparkles,
  Zap,
  Loader2,
  Code2,
} from "lucide-react";

/**
 * Official Visual Studio Code Extensions Codicon (3 grid squares + 1 tilted floating diamond).
 */
function VscodeExtensionsIcon({
  size = 18,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M1.5 1H6.5V6H1.5V1ZM2.5 2V5H5.5V2H2.5ZM1.5 7.5H6.5V12.5H1.5V7.5ZM2.5 8.5V11.5H5.5V8.5H2.5ZM8 7.5H13V12.5H8V7.5ZM9 8.5V11.5H12V8.5H9ZM10.5 1.293L13.707 4.5L10.5 7.707L7.293 4.5L10.5 1.293ZM10.5 2.707L8.707 4.5L10.5 6.293L12.293 4.5L10.5 2.707Z"
      />
    </svg>
  );
}

/**
 * Total virtual duration in milliseconds for one complete video playback loop (14 seconds).
 */
const TOTAL_DURATION = 14000;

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
 * - Pure Loop Video Display: Clean, borderless video preview without player scrubbers or timestamps.
 */
export default function VSCodeVideoAnimation() {
  // Playback state: true = playing, false = paused
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // Playhead position in milliseconds (0 to TOTAL_DURATION)
  const [timeMs, setTimeMs] = useState<number>(0);

  // Demonstration mode: 'gui' (Marketplace UI) or 'cli' (integrated terminal command)
  const [mode, setMode] = useState<"gui" | "cli">("gui");

  // Performance timer references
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
        const delta = now - lastTimeRef.current;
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
  }, [isPlaying]);

  /**
   * Toggle between Play and Pause.
   */
  const togglePlay = () => setIsPlaying((p) => !p);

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
              <VscodeExtensionsIcon size={13} />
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
          <div className={s.actIcon} data-active={!isChatActive} title="Extensions (Ctrl+Shift+X)">
            <VscodeExtensionsIcon size={18} />
          </div>

          {/* Rayucode Mascot Icon in Activity Bar (lights up once installed) */}
          {isInstalled && (
            <div
              className={`${s.actIcon} ${s.actRayu}`}
              data-active={isChatActive}
              title="Rayucode AI Assistant"
            >
              <Image
                src="/rayu-mascot.png"
                alt="Rayucode"
                width={20}
                height={18}
                style={{ objectFit: "contain" }}
              />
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
              <div className={s.sidebarTitle} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <VscodeExtensionsIcon size={12} />
                <span>Extensions: Marketplace</span>
              </div>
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
                    <Image
                      src="/rayu-mascot.png"
                      alt="Rayucode"
                      width={32}
                      height={28}
                      className={s.mascotImg}
                      priority
                    />
                  </div>
                  <div className={s.extInfo}>
                    <div className={s.extName}>
                      <span>Rayucode</span>
                      <Check size={12} style={{ color: "#3dbd84" }} />
                    </div>
                    <div className={s.extDesc}>
                      The Rayu AI coding agent in VS Co...
                    </div>
                    <div className={s.extAuthor}>Rayu Choeng</div>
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
                  <Settings size={14} className={s.extGear} />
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
                <div style={{ display: "flex", alignItems: "center", gap: 7, color: "#fff", fontWeight: 600 }}>
                  <Image src="/rayu-mascot.png" alt="Rayucode" width={18} height={16} style={{ objectFit: "contain" }} />
                  <span>Rayucode</span>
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
                  <strong style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <Image src="/rayu-mascot.png" alt="Rayucode" width={14} height={12} style={{ objectFit: "contain" }} />
                    Rayu Agent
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

        {/* Animated Virtual Mouse Cursor Clicking "Install" */}
        {timeMs >= 2000 && timeMs < 4000 && mode === "gui" && (
          <div
            className={s.virtualCursor}
            style={{
              left:
                timeMs < 3100
                  ? `${90 - ((timeMs - 2000) / 1100) * 28}%`
                  : "62%",
              top:
                timeMs < 3100
                  ? `${48 - ((timeMs - 2000) / 1100) * 16}%`
                  : "32%",
              transform: timeMs >= 3200 && timeMs < 3500 ? "scale(0.85)" : "scale(1)",
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="#fff"
              stroke="#000"
              strokeWidth="1.5"
            >
              <path d="M4 3l14 11-7 1 4 7-3 1-4-7-4 4V3z" />
            </svg>
            {timeMs >= 3200 && timeMs < 3600 && <span className={s.clickRipple} />}
          </div>
        )}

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

      {/* ── Subtle 2px Bottom Progress Line ── */}
      <div
        className={s.progressLine}
        style={{ width: `${(timeMs / TOTAL_DURATION) * 100}%` }}
      />
    </div>
  );
}
