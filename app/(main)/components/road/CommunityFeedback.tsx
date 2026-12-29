"use client";

import { useId } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { PublicTestimonial } from "@/lib/testimonials";
import { useRelayLang } from "../relayLang";
import s from "./CommunityFeedback.module.css";

/**
 * "Community feedback" — admin-approved testimonials in Blue-Aurora speech
 * bubbles, with an honest invite card when nothing has been published yet.
 */

const DEFAULT_HEADING = "What the community says.";
const DEFAULT_INTRO =
  "Notes from people using Rayu Code. Only community feedback published by our team appears here.";
const DEFAULT_HEADING_KM = "សហគមន៍និយាយអ្វីខ្លះ។";
const DEFAULT_INTRO_KM =
  "កំណត់សម្គាល់ពីអ្នកដែលកំពុងប្រើ រាយុកូដ។ មានតែមតិយោបល់សហគមន៍ដែលក្រុមការងារបានបង្ហោះប៉ុណ្ណោះដែលបង្ហាញនៅទីនេះ។";

export interface CommunityFeedbackProps {
  testimonials: PublicTestimonial[];
  heading?: string;
  headingKm?: string;
  intro?: string;
  introKm?: string;
  className?: string;
  notice?: string;
}

function initialsOf(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return `${first}${last}`.toUpperCase();
}

function StarRow({ rating }: { rating: number }) {
  const [lang] = useRelayLang();
  const km = lang === "km";
  const rounded = Math.max(0, Math.min(5, Math.round(rating)));
  const stars = [1, 2, 3, 4, 5];
  return (
    <div
      className={s.stars}
      role="img"
      aria-label={km ? `វាយតម្លៃ ${rounded} ក្នុងចំណោម 5` : `Rated ${rounded} out of 5`}
    >
      {stars.map((n) => (
        <svg
          key={n}
          viewBox="0 0 24 24"
          width="16"
          height="16"
          aria-hidden="true"
          focusable="false"
          className={n <= rounded ? `${s.star} ${s.starOn}` : `${s.star} ${s.starOff}`}
        >
          <path d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4Z" />
        </svg>
      ))}
    </div>
  );
}

function SpeechBubbleIcon() {
  return (
    <svg
      viewBox="0 0 32 32"
      width="34"
      height="34"
      fill="none"
      stroke="#7EC2FF"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 5.5h22A1.5 1.5 0 0 1 28.5 7v13a1.5 1.5 0 0 1-1.5 1.5H13.5L7 26v-4.5H5A1.5 1.5 0 0 1 3.5 20V7A1.5 1.5 0 0 1 5 5.5Z" />
      <circle cx="10" cy="13.5" r="1.3" fill="#7EC2FF" stroke="none" />
      <circle cx="16" cy="13.5" r="1.3" fill="#7EC2FF" stroke="none" />
      <circle cx="22" cy="13.5" r="1.3" fill="#7EC2FF" stroke="none" />
    </svg>
  );
}

export default function CommunityFeedback({
  testimonials,
  heading = DEFAULT_HEADING,
  headingKm = DEFAULT_HEADING_KM,
  intro = DEFAULT_INTRO,
  introKm = DEFAULT_INTRO_KM,
  className,
  notice,
}: CommunityFeedbackProps) {
  const [lang] = useRelayLang();
  const km = lang === "km";
  const headingId = useId();
  const rootClass = className ? `${s.root} ${className}` : s.root;
  const published = Array.isArray(testimonials) ? testimonials : [];

  return (
    <section className={rootClass} aria-labelledby={headingId}>
      <svg
        className={s.aurora}
        viewBox="0 0 1440 720"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id="feedback-aurora-blue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#006EFF" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#006EFF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="feedback-aurora-teal" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00E6CB" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#00E6CB" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="1120" cy="130" rx="620" ry="340" fill="url(#feedback-aurora-blue)" />
        <ellipse cx="260" cy="560" rx="520" ry="300" fill="url(#feedback-aurora-teal)" />
      </svg>

      <div className={s.inner}>
        <div className={s.head}>
          <p className={s.kicker}>{km ? "មតិយោបល់សហគមន៍" : "Community feedback"}</p>
          <h2 id={headingId} className={s.h2}>
            {km ? headingKm : heading}
          </h2>
          <p className={s.intro}>{km ? introKm : intro}</p>
        </div>

        {notice ? <p className={s.notice}>{notice}</p> : null}

        {published.length === 0 ? (
          <div className={s.inviteCard}>
            <span className={s.inviteIcon} aria-hidden="true">
              <SpeechBubbleIcon />
            </span>
            <div className={s.inviteBody}>
              <h3 className={s.inviteTitle}>
                {km ? "បានប្រើ រាយុកូដ ហើយមែនទេ? ប្រាប់យើងពីបទពិសោធន៍របស់អ្នក។" : "Used RayuCode? Tell us how it went."}
              </h3>
              <p className={s.inviteText}>
                {km ? (
                  <>
                    ចែករំលែកមតិយោបល់ជាមួយក្រុមការងារ ឬក្នុងសហគមន៍ Rayu។ សម្តីសហគមន៍ដែលបានអនុម័តដោយ
                    អ្នកគ្រប់គ្រងនឹងបង្ហាញនៅទីនេះ &mdash; អ្នកអាចស្នើសុំបង្ហាញដោយអនាមិក។
                  </>
                ) : (
                  <>
                    Share feedback with the team or in the Rayu community. Admin-approved community
                    quotes appear here &mdash; you can ask to stay anonymous.
                  </>
                )}
              </p>
              <div className={s.inviteActions}>
                <Link href="/social" className={s.primaryBtn}>
                  {km ? "ចូលរួមសហគមន៍" : "Join the community"}{" "}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <a
                  href="https://t.me/rayu_code"
                  className={s.ghostBtn}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Telegram @rayu_code
                  <span className={s.srOnly}>{km ? " (បើកក្នុងផ្ទាំងថ្មី)" : " (opens in new tab)"}</span>
                </a>
                <Link href="/download" className={s.quietLink}>
                  {km ? "ដំឡើង រាយុកូដ" : "Install Rayu Code"}
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <ul className={s.grid}>
            {published.map((t) => {
              const rawName = t.authorName.trim();
              const isAnonymous = rawName === "" || rawName.toLowerCase() === "anonymous";
              const displayName = isAnonymous ? (km ? "អនាមិក" : "Anonymous") : rawName;
              const role = t.authorRole?.trim();
              const rating = t.rating ?? 0;
              const quote = t.quote.trim();
              return (
                <li key={t.id} className={isAnonymous ? `${s.item} ${s.itemAnon}` : s.item}>
                  <figure className={s.bubble}>
                    {rating > 0 ? <StarRow rating={rating} /> : null}
                    <blockquote className={s.quote}>
                      <p className={s.quoteText}>{`\u201C${quote}\u201D`}</p>
                    </blockquote>
                  </figure>
                  <div className={s.person}>
                    {isAnonymous ? (
                      <span className={s.mascotAvatar} aria-hidden="true">
                        <Image
                          src="/brand-showcase/rayu-mascot.png"
                          alt=""
                          width={864}
                          height={1152}
                          sizes="(max-width: 560px) 64px, 72px"
                        />
                      </span>
                    ) : (
                      <span className={s.avatar} aria-hidden="true">
                        <span className={s.initials}>{initialsOf(rawName)}</span>
                      </span>
                    )}
                    <span className={s.personText}>
                      <span className={s.name}>{displayName}</span>
                      {role ? <span className={s.role}>{role}</span> : null}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
