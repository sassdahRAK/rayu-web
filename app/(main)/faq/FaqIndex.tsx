'use client'

import { useEffect, useRef, useState } from "react";
import { useRelayLang } from "../components/relayLang";
import s from "./faq.module.css";

interface IndexEntry {
  id: string;
  question: string;
}

/**
 * The FAQ index. On desktop it sticks beside the answers and tracks the
 * question in view with IntersectionObserver; below 900px it becomes a sticky
 * "Jump to a question" disclosure. Following any link also moves focus to the
 * target section (tabIndex −1) so keyboard readers land on the answer.
 */
export default function FaqIndex({ entries }: { entries: IndexEntry[] }) {
  const [active, setActive] = useState(entries[0]?.id ?? "");
  const [jumpOpen, setJumpOpen] = useState(false);
  const [lang] = useRelayLang();
  const km = lang === "km";

  useEffect(() => {
    const sections = entries
      .map((entry) => document.getElementById(entry.id))
      .filter((node): node is HTMLElement => node !== null);
    if (sections.length === 0 || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (records) => {
        const visible = records
          .filter((record) => record.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-112px 0px -60% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [entries]);

  // Direct visits to /faq#price should focus the answer, not only scroll to it.
  useEffect(() => {
    const focusHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (!id) return;
      const target = document.getElementById(decodeURIComponent(id));
      if (target instanceof HTMLElement) {
        if (target.tagName !== "A" && target.tagName !== "BUTTON") {
          target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        }
        setActive(target.id);
      }
    };
    focusHash();
    window.addEventListener("hashchange", focusHash);
    return () => window.removeEventListener("hashchange", focusHash);
  }, []);

  function follow(id: string) {
    setActive(id);
    setJumpOpen(false);
    // Let the native anchor scroll, then move focus without a second jump.
    window.setTimeout(() => {
      document.getElementById(id)?.focus({ preventScroll: true });
    }, 0);
  }

  const list = (
    <ol className={s.indexList}>
      {entries.map((entry) => (
        <li key={entry.id}>
          <a
            href={`#${entry.id}`}
            className={active === entry.id ? s.indexLinkActive : undefined}
            aria-current={active === entry.id ? "true" : undefined}
            onClick={() => follow(entry.id)}
          >
            <span lang={km ? "km" : undefined}>{entry.question}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  const detailsRef = useRef<HTMLDetailsElement | null>(null);

  return (
    <>
      <nav className={s.index} aria-label={km ? "សំណួរ" : "Questions"}>
        <p className={s.indexTitle} lang={km ? "km" : undefined}>{km ? "សំណួរ" : "Questions"}</p>
        {list}
      </nav>

      <details
        ref={detailsRef}
        className={s.jump}
        open={jumpOpen}
        onToggle={(event) => setJumpOpen(event.currentTarget.open)}
      >
        <summary lang={km ? "km" : undefined}>{km ? "រំលងទៅកាន់សំណួរ" : "Jump to a question"}</summary>
        <div className={s.jumpBody}>{list}</div>
      </details>
    </>
  );
}
