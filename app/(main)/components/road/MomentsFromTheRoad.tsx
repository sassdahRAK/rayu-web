"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  X,
} from "lucide-react";
import {
  EVENT_META,
  EVENT_META_KM,
  EVENT_MOMENTS,
  EVENT_MOMENTS_KM,
  type EventMoment,
} from "../../about/eventMomentsData";
import { useRelayLang } from "../relayLang";
import s from "./MomentsFromTheRoad.module.css";

/**
 * "Moments from the road" — a Blue-Aurora depth carousel of real event photos.
 *
 * Server-rendered, horizontally scrollable and fully readable without
 * JavaScript; after hydration the active (centered) card comes forward while
 * its neighbours dim, and each card opens a portalled story dialog.
 */

const DEFAULT_HEADING = "Moments from the road.";
const DEFAULT_INTRO =
  "RayuCode is built in Cambodia, by people you can meet. At Franco tech in Phnom Penh we put the agent in front of developers and students and let the demos speak.";
const DEFAULT_HEADING_KM = "ពេលវេលាពីដំណើររបស់យើង។";
const DEFAULT_INTRO_KM =
  "រាយុកូដ ត្រូវបានបង្កើតនៅកម្ពុជា ដោយមនុស្សដែលអ្នកអាចជួបផ្ទាល់។ នៅ Franco tech ក្នុងរាជធានីភ្នំពេញ យើងបាននាំភ្នាក់ងារនេះមកឲ្យអ្នកអភិវឌ្ឍន៍ និងនិស្សិតមើលផ្ទាល់ ហើយឲ្យការបង្ហាញនិយាយដោយខ្លួនឯង។";

export interface MomentsFromTheRoadProps {
  heading?: string;
  headingKm?: string;
  intro?: string;
  introKm?: string;
  className?: string;
  notice?: string;
  /** Optional anchor id so links can target the section (e.g. "moments"). */
  id?: string;
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function MomentsFromTheRoad({
  heading = DEFAULT_HEADING,
  headingKm = DEFAULT_HEADING_KM,
  intro = DEFAULT_INTRO,
  introKm = DEFAULT_INTRO_KM,
  className,
  notice,
  id,
}: MomentsFromTheRoadProps) {
  const [lang] = useRelayLang();
  const km = lang === "km";
  const moments: EventMoment[] = km ? EVENT_MOMENTS_KM : EVENT_MOMENTS;
  const meta = km ? EVENT_META_KM : EVENT_META;
  const total = moments.length;
  const headingId = useId();

  const midIndex = Math.floor(total / 2);
  const [mounted, setMounted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(midIndex);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");

  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const cardButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const lastOpenIndexRef = useRef<number | null>(null);
  const wasOpenRef = useRef(false);
  const animFrameRef = useRef<number | null>(null);
  const animatingRef = useRef(false);
  const activeIndexRef = useRef(midIndex);

  // Keep the ref in sync with every state-driven index change.
  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const cancelAnim = useCallback(() => {
    if (animFrameRef.current !== null) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    const track = trackRef.current;
    if (track) track.style.scrollSnapType = "";
    animatingRef.current = false;
  }, []);

  // Cancel any in-flight tween on unmount.
  useEffect(() => {
    return () => {
      cancelAnim();
    };
  }, [cancelAnim]);

  const centerOn = useCallback(
    (index: number, behavior: ScrollBehavior) => {
      const track = trackRef.current;
      const card = cardRefs.current[index];
      if (!track || !card) return;
      const rawLeft = card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
      const maxLeft = Math.max(0, track.scrollWidth - track.clientWidth);
      const left = Math.max(0, Math.min(rawLeft, maxLeft));

      cancelAnim();

      if (behavior === "auto" || prefersReducedMotion()) {
        track.scrollLeft = left;
        return;
      }

      const from = track.scrollLeft;
      if (Math.abs(left - from) < 1) {
        track.scrollLeft = left;
        return;
      }

      // Drive the tween ourselves: native smooth scroll fights CSS mandatory
      // snap when clicks overlap, so snap is suspended for the duration.
      animatingRef.current = true;
      track.style.scrollSnapType = "none";
      const duration = 340;
      const start = performance.now();

      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        track.scrollLeft = from + (left - from) * eased;
        if (progress < 1) {
          animFrameRef.current = window.requestAnimationFrame(step);
          return;
        }
        animFrameRef.current = null;
        track.scrollLeft = left;
        track.style.scrollSnapType = "";
        animatingRef.current = false;
      };

      animFrameRef.current = window.requestAnimationFrame(step);
    },
    [cancelAnim],
  );

  // Center the middle card and switch on the JS-only depth treatment before
  // the first paint, so the server HTML stays plain and readable.
  useIsomorphicLayoutEffect(() => {
    setMounted(true);
    activeIndexRef.current = midIndex;
    setActiveIndex(midIndex);
    centerOn(midIndex, "auto");
  }, [centerOn, midIndex]);

  // Track whichever card is closest to the viewport centre while scrolling.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || total === 0) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      if (animatingRef.current) return;
      const center = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      cardRefs.current.forEach((card, index) => {
        if (!card) return;
        const dist = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = index;
        }
      });
      activeIndexRef.current = best;
      setActiveIndex((prev) => (prev === best ? prev : best));
    };
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(measure);
    };
    const onUserScrollStart = () => {
      if (animatingRef.current) cancelAnim();
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("wheel", onUserScrollStart, { passive: true });
    track.addEventListener("touchstart", onUserScrollStart, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("wheel", onUserScrollStart);
      track.removeEventListener("touchstart", onUserScrollStart);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [cancelAnim, total]);

  // Keep the active card centered when the viewport (or card width) changes —
  // never infer the target from a transient mid-tween scroll position.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || total === 0) return;
    let raf = 0;
    const onResize = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        if (!trackRef.current) return;
        centerOn(activeIndexRef.current, "auto");
      });
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [centerOn, total]);

  const goTo = useCallback(
    (index: number) => {
      if (total === 0) return;
      const next = ((index % total) + total) % total;
      activeIndexRef.current = next;
      setActiveIndex(next);
      centerOn(next, prefersReducedMotion() ? "auto" : "smooth");
    },
    [centerOn, total],
  );

  function openStory(index: number) {
    lastFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lastOpenIndexRef.current = index;
    setOpenIndex(index);
    setAnnounce(`Story opened: ${moments[index]?.title ?? "moment"}`);
  }

  const closeStory = useCallback(() => {
    setOpenIndex(null);
    const index = lastOpenIndexRef.current;
    if (index !== null) {
      activeIndexRef.current = index;
      setActiveIndex(index);
      centerOn(index, "auto");
    }
  }, [centerOn]);

  const isOpen = openIndex !== null;

  // Lock page scroll while the story dialog is open.
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Escape closes the dialog wherever focus happens to be.
  useEffect(() => {
    if (!isOpen) return;
    const onWindowKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeStory();
      }
    };
    window.addEventListener("keydown", onWindowKeyDown);
    return () => window.removeEventListener("keydown", onWindowKeyDown);
  }, [isOpen, closeStory]);

  // Move focus into the dialog on open, and restore it on close.
  useEffect(() => {
    if (!isOpen) {
      if (!wasOpenRef.current) return;
      wasOpenRef.current = false;
      const index = lastOpenIndexRef.current;
      window.requestAnimationFrame(() => {
        const target = lastFocusedRef.current;
        if (target && document.contains(target)) {
          target.focus();
          return;
        }
        if (index !== null) cardButtonRefs.current[index]?.focus();
      });
      return;
    }
    wasOpenRef.current = true;
    const raf = window.requestAnimationFrame(() => closeBtnRef.current?.focus());
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen]);

  function stepStory(delta: number) {
    if (openIndex === null || total === 0) return;
    const next = (openIndex + delta + total) % total;
    lastOpenIndexRef.current = next;
    setOpenIndex(next);
    setAnnounce(
      km
        ? `ព្រឹត្តិការណ៍ ${next + 1} ក្នុងចំណោម ${total}: ${moments[next].title}`
        : `Moment ${next + 1} of ${total}: ${moments[next].title}`,
    );
  }

  function handleTrackKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (total === 0) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(total - 1);
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (total === 0) return;
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % total;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + total) % total;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = total - 1;
    }
    if (next === -1) return;
    event.preventDefault();
    goTo(next);
    tabRefs.current[next]?.focus();
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeStory();
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepStory(-1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stepStory(1);
      return;
    }
    if (event.key !== "Tab") return;
    const panel = dialogRef.current;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((node) => node.getClientRects().length > 0);
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const current = document.activeElement;
    if (event.shiftKey) {
      if (current === first || !panel.contains(current)) {
        event.preventDefault();
        last.focus();
      }
    } else if (current === last || !panel.contains(current)) {
      event.preventDefault();
      first.focus();
    }
  }

  const openMoment = openIndex !== null ? moments[openIndex] ?? null : null;
  const rootClass = className ? `${s.root} ${className}` : s.root;
  const metaCity = meta.location.split(",")[0]?.trim() || meta.location;

  return (
    <section
      id={id}
      className={rootClass}
      data-js={mounted ? "true" : undefined}
      aria-labelledby={headingId}
    >
      <svg
        className={s.aurora}
        viewBox="0 0 1440 720"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id="road-aurora-blue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#006EFF" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#006EFF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="road-aurora-teal" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00E6CB" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#00E6CB" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="320" cy="120" rx="640" ry="360" fill="url(#road-aurora-blue)" />
        <ellipse cx="1180" cy="560" rx="540" ry="320" fill="url(#road-aurora-teal)" />
      </svg>

      <div className={s.inner}>
        <div className={s.head}>
          <div className={s.headCopy}>
            <p className={s.kicker}>{km ? "កន្លែងដែលអ្នកអាចជួបយើង" : "Where you can meet us"}</p>
            <h2 id={headingId} className={s.h2}>
              {km ? headingKm : heading}
            </h2>
            <p className={s.intro}>{km ? introKm : intro}</p>
          </div>
          <div className={s.metaBlock}>
            <span className={s.metaChip}>
              <MapPin size={14} strokeWidth={1.8} aria-hidden="true" />
              {meta.name} · {metaCity}
            </span>
            <span className={s.metaChip}>
              <Calendar size={14} strokeWidth={1.8} aria-hidden="true" />
              {meta.dates}
            </span>
          </div>
        </div>

        {total > 0 ? (
          <div className={s.trackWrap}>
            <div
              ref={trackRef}
              className={s.track}
              role="group"
              aria-roledescription="carousel"
              aria-label={
                km
                  ? "រូបភាពព្រឹត្តិការណ៍ រាយុកូដ — អូសផ្ដេកបាន"
                  : "RayuCode event memories — horizontally scrollable"
              }
              onKeyDown={handleTrackKeyDown}
            >
              {moments.map((moment, index) => (
                <article
                  key={moment.id}
                  id={`road-moment-${moment.id}`}
                  ref={(node) => {
                    cardRefs.current[index] = node;
                  }}
                  className={s.card}
                  data-active={index === activeIndex}
                  data-portrait={moment.height > moment.width ? "true" : undefined}
                  aria-roledescription="slide"
                  aria-label={
                    km
                      ? `${index + 1} ក្នុងចំណោម ${total}: ${moment.title}`
                      : `${index + 1} of ${total}: ${moment.title}`
                  }
                >
                  <div className={s.cardMedia}>
                    <Image
                      src={moment.src}
                      alt={moment.alt}
                      width={moment.width}
                      height={moment.height}
                      sizes="(max-width: 640px) 82vw, 540px"
                      className={s.cardImg}
                      loading={index <= 1 ? "eager" : "lazy"}
                    />
                    <div className={s.cardTop}>
                      <span className={s.cardTag}>{moment.tag}</span>
                      <span className={s.cardDate}>{moment.dateLabel}</span>
                    </div>
                    <div className={s.cardBottom}>
                      <h3 className={s.cardTitle}>{moment.title}</h3>
                      <p className={s.cardCaption}>{moment.caption}</p>
                      <span className={s.viewStory} aria-hidden="true">
                        {km ? "មើលរឿងរ៉ាវ" : "View story"} <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                  <button
                    ref={(node) => {
                      cardButtonRefs.current[index] = node;
                    }}
                    type="button"
                    className={s.cardHit}
                    onClick={() => openStory(index)}
                    aria-label={km ? `បើករឿងរ៉ាវ: ${moment.title}` : `Open story: ${moment.title}`}
                  />
                </article>
              ))}
            </div>
          </div>
        ) : null}

        {notice ? <p className={s.notice}>{notice}</p> : null}

        {total > 0 ? (
          <div className={s.controls}>
            <div
              className={s.tabList}
              role="tablist"
              aria-label={km ? "ជ្រើសព្រឹត្តិការណ៍មួយ" : "Choose an event moment"}
            >
              {moments.map((moment, index) => (
                <button
                  key={moment.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={index === activeIndex}
                  aria-controls={`road-moment-${moment.id}`}
                  aria-label={
                    km
                      ? `ទៅព្រឹត្តិការណ៍ ${index + 1}: ${moment.title}`
                      : `Go to moment ${index + 1}: ${moment.title}`
                  }
                  tabIndex={index === activeIndex ? 0 : -1}
                  className={s.tab}
                  onClick={() => goTo(index)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  <span className={s.tabBar} data-on={index === activeIndex} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className={s.srOnly} role="status">
          {announce}
        </p>
      </div>

      {mounted && openIndex !== null && openMoment
        ? createPortal(
            <div
              className={s.overlay}
              onClick={(event) => {
                if (event.target === event.currentTarget) closeStory();
              }}
              onKeyDown={handleDialogKeyDown}
            >
              <div
                ref={dialogRef}
                className={s.dialog}
                role="dialog"
                aria-modal="true"
                aria-labelledby="moment-dialog-title"
                aria-describedby="moment-dialog-story"
              >
                <div className={s.dialogStage}>
                  <Image
                    key={openMoment.id}
                    src={openMoment.fullSrc}
                    alt={openMoment.alt}
                    width={openMoment.fullWidth}
                    height={openMoment.fullHeight}
                    sizes="(max-width: 860px) 92vw, 640px"
                    className={s.dialogImg}
                  />
                  <div className={s.stageNav}>
                    <button
                      type="button"
                      className={s.stageBtn}
                      onClick={() => stepStory(-1)}
                      aria-label={km ? "រូបភាពមុន" : "Previous photo"}
                    >
                      <ChevronLeft size={20} aria-hidden="true" />
                    </button>
                    <span className={s.stageCount}>
                      {openIndex + 1} / {total}
                    </span>
                    <button
                      type="button"
                      className={s.stageBtn}
                      onClick={() => stepStory(1)}
                      aria-label={km ? "រូបភាពបន្ទាប់" : "Next photo"}
                    >
                      <ChevronRight size={20} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className={s.dialogPanel}>
                  <div className={s.dialogTop}>
                    <span className={s.dialogTag}>{openMoment.tag}</span>
                    <button
                      ref={closeBtnRef}
                      type="button"
                      className={s.closeBtn}
                      onClick={closeStory}
                      aria-label={km ? "បិទរឿងរ៉ាវ" : "Close story"}
                    >
                      <X size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>

                  <h3 id="moment-dialog-title" className={s.dialogTitle}>
                    {openMoment.title}
                  </h3>

                  <ul className={s.dialogMeta}>
                    <li>
                      <MapPin size={14} strokeWidth={1.8} aria-hidden="true" />
                      <span>{meta.location}</span>
                    </li>
                    <li>
                      <Calendar size={14} strokeWidth={1.8} aria-hidden="true" />
                      <span>{openMoment.dateLabel}</span>
                    </li>
                  </ul>

                  <hr className={s.hr} />

                  <p id="moment-dialog-story" className={s.dialogStory}>
                    {openMoment.story}
                  </p>

                  <p className={s.eventBox}>{meta.fullName}</p>

                  <div className={s.brandLine}>
                    <Image
                      src="/brand/Fox.svg"
                      alt=""
                      width={40}
                      height={40}
                      unoptimized
                      className={s.brandMark}
                    />
                    <span className={s.brandCopy}>
                      <span lang="km" className={s.khmer}>
                        រាយុកូដ
                      </span>
                      <span className={s.brandNote}>
                        {km ? "រាយុកូដ · ផលិតនៅកម្ពុជា" : "RayuCode · Made in Cambodia"}
                      </span>
                    </span>
                  </div>

                  <div className={s.dialogFoot}>
                    <div className={s.dialogSteps}>
                      <button type="button" className={s.stepBtn} onClick={() => stepStory(-1)}>
                        <ArrowLeft size={15} aria-hidden="true" />{" "}
                        {km ? "ព្រឹត្តិការណ៍មុន" : "Prev moment"}
                      </button>
                      <button type="button" className={s.stepBtn} onClick={() => stepStory(1)}>
                        {km ? "ព្រឹត្តិការណ៍បន្ទាប់" : "Next moment"}{" "}
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                    <div className={s.dialogActions}>
                      <Link href="/download" className={s.primaryLink}>
                        {km ? "សាកល្បងអ្វីដែលយើងបានបង្ហាញ" : "Try what we demoed"}
                      </Link>
                      <Link href="/social" className={s.ghostLink}>
                        {km ? "ជួបសហគមន៍របស់យើង" : "Meet our community"}{" "}
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
