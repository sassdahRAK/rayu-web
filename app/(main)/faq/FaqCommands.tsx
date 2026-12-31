"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useRelayLang } from "../components/relayLang";
import s from "./faq.module.css";

interface Command {
  label: string;
  command: string;
}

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
 * Command strips in FAQ answers. Each command sits on a graphite strip with a
 * Copy button that shows and announces "Copied" for 1.5 seconds; when the
 * clipboard is denied the strip's command is selected for manual copying.
 */
export default function FaqCommands({ commands }: { commands: Command[] }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lang] = useRelayLang();
  const km = lang === "km";
  const failedNotice = km
    ? "មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ។ ពាក្យបញ្ជាត្រូវបានជ្រើសរើស — សូមចម្លងវាដោយខ្លួនឯង។"
    : "Couldn\u2019t copy automatically. The command is selected \u2014 copy it manually.";

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const copy = useCallback(async (text: string, label: string) => {
    const ok = await writeClipboard(text);
    if (!ok) {
      setNotice(failedNotice);
      const el = document.querySelector<HTMLElement>(`[data-faq-cmd="${label}"] code`);
      if (el) {
        try {
          const range = document.createRange();
          range.selectNodeContents(el);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
        } catch {
          // Selection is a convenience; the message still explains what to copy.
        }
      }
      return;
    }
    setNotice("");
    setCopied(text);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(null), 1500);
  }, [failedNotice]);

  return (
    <div className={s.cmds}>
      <dl className={s.cmdList}>
        {commands.map(({ label, command }) => {
          const isCopied = copied === command;
          return (
            <div className={s.cmdItem} key={label} data-faq-cmd={label}>
              <dt lang={km ? "km" : undefined}>{label}</dt>
              <dd>
                <span className={s.cmdStrip}>
                  <code>{command}</code>
                  <button
                    type="button"
                    className={s.cmdCopy}
                    data-copied={isCopied ? "true" : undefined}
                    aria-label={km ? `ចម្លងពាក្យបញ្ជា៖ ${label}` : `Copy command: ${label}`}
                    onClick={() => void copy(command, label)}
                  >
                    {isCopied ? (
                      <Check size={14} aria-hidden="true" />
                    ) : (
                      <Copy size={14} aria-hidden="true" />
                    )}
                    <span lang={km ? "km" : undefined}>
                      {isCopied ? (km ? "បានចម្លង" : "Copied") : (km ? "ចម្លង" : "Copy")}
                    </span>
                  </button>
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="sr-only" role="status" aria-live="polite" lang={km ? "km" : undefined}>
        {copied ? (km ? "បានចម្លងពាក្យបញ្ជា។" : "Command copied.") : notice}
      </p>
    </div>
  );
}
