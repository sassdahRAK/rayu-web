"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { X } from "lucide-react";
import { promptFor } from "@/lib/installProducts";
import type { InstallOs } from "@/lib/installOs";
import s from "./download.module.css";

/**
 * GuidedTerminal
 *
 * The dialog behind the Install button on `/download`. It cannot install
 * anything: a browser is not allowed to start a local process, so this walks
 * the visitor through what to type in their own terminal instead of pretending
 * the page did it for them.
 */

interface GuidedTerminalProps {
  open: boolean;
  onClose: () => void;
  command: string;
  os: InstallOs;
  productName: string;
  /** True when the page's copy already succeeded before the dialog opened. */
  copied: boolean;
}

const TITLE_ID = "guided-terminal-title";

/** Where to find a terminal on each OS, in the words the OS itself uses. */
const OPEN_TERMINAL_HINT: Record<InstallOs, string> = {
  macos: "\u2318 + Space, type Terminal, press Return",
  linux: "Ctrl + Alt + T",
  windows: "Win + X, then Terminal (or PowerShell)",
};

export default function GuidedTerminal({
  open,
  onClose,
  command,
  os,
  productName,
  copied,
}: GuidedTerminalProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const [localCopied, setLocalCopied] = useState(false);

  // The page passes an inline callback, so keep the latest one in a ref instead
  // of re-running the open effect (which would mis-capture the focus target).
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // A fresh command means the previous "Copied" badge no longer applies.
  useEffect(() => {
    setLocalCopied(false);
  }, [command]);

  // Esc closes, the body stops scrolling, and focus moves to the close button.
  // Cleanup restores both the scroll position and the previously focused element.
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
      if (event.target === event.currentTarget) onClose();
    },
    [onClose],
  );

  const copyLocally = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(command);
      setLocalCopied(true);
    } catch {
      // Clipboard permission denied or an insecure context: the step list still
      // tells the visitor to select the command and copy it by hand.
      setLocalCopied(false);
    }
  }, [command]);

  if (!open) return null;

  return (
    <div className={s.overlay} onClick={onBackdropClick}>
      <div
        className={s.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
      >
        <div className={s.dialogHead}>
          <div>
            <h2 className={s.dialogTitle} id={TITLE_ID}>
              Run the installer
            </h2>
            <p className={s.dialogSub}>{productName}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className={s.dialogClose}
            onClick={onClose}
            aria-label="Close the installer guide"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className={s.dialogCmd}>
          <span aria-hidden="true">{promptFor(os).trimEnd()}</span>
          <code className={s.dialogCmdText}>{command}</code>
          <button
            type="button"
            className={s.dialogCopy}
            onClick={() => void copyLocally()}
          >
            {localCopied ? "Copied" : "Copy"}
          </button>
        </div>

        <ol className={s.steps}>
          <li className={s.stepItem}>
            <span className={s.stepNum} aria-hidden="true">
              1
            </span>
            <span>
              {copied
                ? "The command is on your clipboard."
                : "Copy it with the button above."}
            </span>
          </li>
          <li className={s.stepItem}>
            <span className={s.stepNum} aria-hidden="true">
              2
            </span>
            <span>
              Open Terminal: <span className={s.kbd}>{OPEN_TERMINAL_HINT[os]}</span>
            </span>
          </li>
          <li className={s.stepItem}>
            <span className={s.stepNum} aria-hidden="true">
              3
            </span>
            <span>
              Paste it and press Return. The installer verifies SHA-256 before
              anything is replaced.
            </span>
          </li>
        </ol>

        <p className={s.dialogFoot}>
          This page cannot open Terminal or press Return for you. Browsers are not
          allowed to run local commands.
        </p>
      </div>
    </div>
  );
}
