'use client'

import { useEffect, useRef, useState } from "react";
import { useRelayLang } from "../components/relayLang";
import s from "./faq.module.css";

interface IndexEntry {
  id: string;
  question: string;
}

function entryElement(id: string): HTMLElement | null {
  const node = document.getElementById(id);
  return node instanceof HTMLElement ? node : null;
}

/** Answers are native <details>; an index jump always lands on an open one. */
function openEntry(node: HTMLElement) {
  if (node instanceof HTMLDetailsElement && !node.open) node.open = true;
}

/**
 * The FAQ index. On desktop it sticks beside the answers; one accent bar
 * slides between the active question (transform 200ms) as an
 * IntersectionObserver follows the scroll. Below 900px it becomes a sticky
 * "Jump to a question" disclosure with the same animated answer treatment.
 * Following any link opens the target card and moves focus to it (tabIndex
 * −1) so keyboard readers land on the answer.
 */
export default function FaqIndex({ entries }: { entries: IndexEntry[] }) {
  const [active, setActive] = useState(entries[0]?.id ?? "");
  const [jumpOpen, setJumpOpen] = useState(false);
  const [marker, setMarker] = useState<{ y: number; h: number } | null>(null);
  const [lang] = useRelayLang();
  const km = lang === "km";
  const listRef = useRef<HTMLOListElement | null>(null);

  useEffect(() => {
    const sections = entries
      .map((entry) => entryElement(entry.id))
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

  // Direct visits to /faq#price should open and focus the answer, not only scroll to it.
  useEffect(() => {
    const focusHash = () => {
      const id = window.location.hash.replace(/^#/, "");
      if (!id) return;
      let target: HTMLElement | null = null;
      try {
        target = document.getElementById(decodeURIComponent(id));
      } catch {
        target = null;
      }
      if (target) {
        openEntry(target);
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

  // The sliding bar reads the active link's offset inside the list. Re-measure
  // when the active entry, label or list geometry changes (resize, wrapping).
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const current = list.querySelector<HTMLElement>('a[aria-current="true"]');
      if (!current) return;
      setMarker((prev) =>
        prev && prev.y === current.offsetTop && prev.h === current.offsetHeight
          ? prev
          : { y: current.offsetTop, h: current.offsetHeight },
      );
    };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(list);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [active, entries, km]);

  function follow(id: string) {
    setActive(id);
    setJumpOpen(false);
    const immediate = entryElement(id);
    if (immediate) openEntry(immediate);
    // Let the native anchor scroll, then move focus without a second jump.
    window.setTimeout(() => {
      const target = entryElement(id);
      if (!target) return;
      openEntry(target);
      target.focus({ preventScroll: true });
    }, 0);
  }

  const renderList = (withMarker: boolean) => (
    <ol className={s.indexList} ref={withMarker ? listRef : undefined}>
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

  return (
    <>
      <nav className={s.index} aria-label={km ? "សំណួរ" : "Questions"}>
        <p className={s.indexTitle} lang={km ? "km" : undefined}>{km ? "សំណួរ" : "Questions"}</p>
        <div className={s.indexTrack}>
          <span
            className={s.indexMarker}
            aria-hidden="true"
            data-ready={marker ? "true" : undefined}
            style={
              marker
                ? { transform: `translate3d(0, ${marker.y}px, 0)`, height: `${marker.h}px` }
                : undefined
            }
          />
          {renderList(true)}
        </div>
      </nav>

      <details
        className={s.jump}
        open={jumpOpen}
        onToggle={(event) => setJumpOpen(event.currentTarget.open)}
      >
        <summary lang={km ? "km" : undefined}>{km ? "រំលងទៅកាន់សំណួរ" : "Jump to a question"}</summary>
        <div className={s.jumpBodyWrap}>
          <div className={s.jumpBodyClip}>
            <div className={s.jumpBody}>{renderList(false)}</div>
          </div>
        </div>
      </details>
    </>
  );
}
