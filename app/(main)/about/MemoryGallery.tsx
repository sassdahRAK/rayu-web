"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useRelayLang } from "../components/relayLang";
import { platesFor } from "./plates";
import s from "./about.module.css";

/**
 * The About memory gallery: a paper-framed accordion of original plates.
 *
 * It borrows the composition of React Bits' accordion-gallery without its
 * runtime: on desktop, pointer, focus or Enter opens one plate and the rest
 * collapse to vertical spines; Esc collapses the open plate; arrow keys move
 * between plates. Without JavaScript, on phones, and below the accordion
 * breakpoint every plate stacks as a plain readable list.
 *
 * Each card carries `data-rv` for the page's one-shot reveal and tracks the
 * cursor into `--mx` / `--my` for the spotlight glow (pure CSS on hover).
 */

export interface MemoryPlate {
  id: string;
  number: string;
  title: string;
  short: string;
  caption: string;
  body: string;
  alt: string;
  art: ReactNode;
  link?: { href: string; label: string };
}

function trackSpotlight(event: ReactPointerEvent<HTMLLIElement>) {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  el.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

export default function MemoryGallery() {
  const [lang] = useRelayLang();
  const km = lang === "km";
  const plates = platesFor(lang);
  const [openId, setOpenId] = useState<string | null>(plates[0]?.id ?? null);
  const [announce, setAnnounce] = useState("");
  // The accordion only engages after hydration; the server HTML stays a full
  // stacked list so every plate is readable without JavaScript.
  const [enhanced, setEnhanced] = useState(false);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setEnhanced(true);
  }, []);

  function openPlate(id: string | null) {
    if (openId === id) return;
    setOpenId(id);
    const next = id ? plates.find((plate) => plate.id === id) : null;
    setAnnounce(
      next
        ? km
          ? `បានបើកផ្លាក ${next.title}។`
          : `${next.title} plate opened.`
        : km
          ? "បានបិទផ្លាក។"
          : "Plate collapsed.",
    );
  }

  function togglePlate(id: string) {
    if (openId === id) {
      setOpenId(null);
      setAnnounce(km ? "បានបិទផ្លាក។" : "Plate collapsed.");
    } else {
      openPlate(id);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      if (openId !== null) {
        event.stopPropagation();
        setOpenId(null);
        setAnnounce(km ? "បានបិទផ្លាក។" : "Plate collapsed.");
      }
      return;
    }
    const target = event.target as HTMLElement | null;
    const index = plates.findIndex((plate) => triggerRefs.current[plate.id] === target);
    if (index === -1) return;
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % plates.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + plates.length) % plates.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = plates.length - 1;
    }
    if (next === -1) return;
    event.preventDefault();
    const id = plates[next].id;
    openPlate(id);
    triggerRefs.current[id]?.focus();
  }

  return (
    <div
      className={s.gallery}
      data-enhanced={enhanced ? "true" : undefined}
      onKeyDown={handleKeyDown}
    >
      <ul className={s.galleryList}>
        {plates.map((plate, index) => {
          const isOpen = openId === plate.id;
          return (
            <li
              key={plate.id}
              className={s.plateItem}
              data-open={isOpen}
              data-rv="card"
              style={{ "--rv-i": index } as CSSProperties}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") openPlate(plate.id);
              }}
              onPointerMove={trackSpotlight}
            >
              <button
                type="button"
                ref={(node) => {
                  triggerRefs.current[plate.id] = node;
                }}
                id={`plate-trigger-${plate.id}`}
                className={s.plateTrigger}
                aria-expanded={isOpen}
                aria-controls={`plate-panel-${plate.id}`}
                onClick={() => togglePlate(plate.id)}
                onFocus={() => openPlate(plate.id)}
              >
                <span className={s.plateNum}>{plate.number}</span>
                <span className={s.plateTitle}>{plate.title}</span>
                <span className={s.plateShort}>{plate.short}</span>
              </button>

              <div
                className={s.platePanel}
                id={`plate-panel-${plate.id}`}
                role="group"
                aria-label={plate.title}
              >
                <h3 className={s.plateHeading}>
                  <span className={s.plateHeadingNum}>{plate.number}</span>
                  <span>{plate.title}</span>
                </h3>
                <figure className={s.plateFigure}>
                  <div className={s.plateArt} role="img" aria-label={plate.alt}>
                    {plate.art}
                  </div>
                  <figcaption className={s.plateCaption}>
                    <p className={s.plateCaptionLine}>{plate.caption}</p>
                    <p className={s.plateBody}>{plate.body}</p>
                    {plate.link && (
                      <Link className={s.plateLink} href={plate.link.href}>
                        {plate.link.label} <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    )}
                  </figcaption>
                </figure>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" role="status">
        {announce}
      </p>
    </div>
  );
}
