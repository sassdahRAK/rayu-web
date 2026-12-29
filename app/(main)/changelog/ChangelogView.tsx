"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { resolveDocHref, resolveDocImageSrc } from "../docs/docText";
import { useRelayLang } from "../components/relayLang";
import type { ChangelogRelease } from "./parseChangelog";
import s from "./changelog.module.css";

/** Flattens a React node subtree into its plain text (code blocks). */
function toText(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(toText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return toText(node.props.children);
  return "";
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or insecure context: fall through to the textarea trick.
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

function CopyCode({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lang] = useRelayLang();
  const km = lang === "km";

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(async () => {
    const ok = await writeClipboard(text);
    setState(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2200);
  }, [text]);

  return (
    <>
      <button
        type="button"
        className={s.copyCode}
        onClick={() => void copy()}
        aria-label={state === "copied" ? (km ? "បានចម្លងកូដ" : "Code copied") : (km ? "ចម្លងកូដ" : "Copy code")}
      >
        {state === "copied" ? (
          <Check size={14} aria-hidden="true" />
        ) : (
          <Copy size={14} aria-hidden="true" />
        )}
        <span lang={km ? "km" : undefined}>
          {state === "copied" ? (km ? "បានចម្លង" : "Copied") : (km ? "ចម្លង" : "Copy")}
        </span>
      </button>
      <span className="sr-only" role="status" lang={km ? "km" : undefined}>
        {state === "copied"
          ? km ? "បានចម្លងកូដ។" : "Code copied."
          : state === "failed"
            ? km
              ? "មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ។ សូមជ្រើសរើសកូដ ហើយចម្លងវាដោយខ្លួនឯង។"
              : "Couldn\u2019t copy automatically. Select the code and copy it manually."
            : ""}
      </span>
    </>
  );
}

function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  return (
    <div className={s.codeBlock}>
      <div className={s.codeBar}>
        <span className={s.codeLang}>{lang || "text"}</span>
        <CopyCode text={code} />
      </div>
      <pre className={s.codePre} tabIndex={0}>
        <code className={lang ? `language-${lang}` : undefined}>{code}</code>
      </pre>
    </div>
  );
}

/**
 * Release reader. Releases sit as stops on one vertical Relay trace, newest
 * first: the newest node alone fills violet and its version numeral is set in
 * Rayu Custom Color. A desktop version index tracks the release in view; below
 * 1000px it collapses to a sticky "Jump to version" disclosure. Markdown is the
 * fetched changelog source, rendered with code blocks that scroll internally
 * and copy with a "Copied" status.
 */
export default function ChangelogView({
  releases,
}: {
  releases: Array<ChangelogRelease & { markdownKm?: string }>;
}) {
  const [active, setActive] = useState(releases[0]?.id ?? "");
  const [jumpOpen, setJumpOpen] = useState(false);
  const [lang] = useRelayLang();
  const km = lang === "km";
  const restLabel = (rest: string) => (km ? rest.replace("(Beta)", "(បេតា)") : rest);
  const shownMarkdown = (release: ChangelogRelease & { markdownKm?: string }) =>
    km && release.markdownKm ? release.markdownKm : release.markdown;

  useEffect(() => {
    const headings = releases
      .map((release) => document.getElementById(release.id))
      .filter((node): node is HTMLElement => node !== null);
    if (headings.length === 0 || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (records) => {
        const visible = records
          .filter((record) => record.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-112px 0px -80% 0px", threshold: 0 },
    );
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [releases]);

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

  const components = useMemo<Components>(
    () => ({
      h1: ({ children }) => <h2 className={s.mdH3}>{children}</h2>,
      h2: ({ children }) => <h3 className={s.mdH3}>{children}</h3>,
      h3: ({ children }) => <h3 className={s.mdH3}>{children}</h3>,
      h4: ({ children }) => <h4 className={s.mdH4}>{children}</h4>,
      p: ({ children }) => <p className={s.mdP}>{children}</p>,
      a: ({ children, href }) => {
        const resolved = resolveDocHref(href) ?? href;
        const external = !!resolved && /^https?:\/\//.test(resolved);
        return (
          <a
            href={resolved}
            className={s.mdLink}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {children}
          </a>
        );
      },
      ul: ({ children }) => <ul className={s.mdUl}>{children}</ul>,
      ol: ({ children }) => <ol className={s.mdOl}>{children}</ol>,
      li: ({ children }) => <li className={s.mdLi}>{children}</li>,
      strong: ({ children }) => <strong className={s.mdStrong}>{children}</strong>,
      code: ({ className, children }) =>
        className && /language-/.test(className) ? (
          <code className={className}>{children}</code>
        ) : (
          <code className={s.mdInlineCode}>{children}</code>
        ),
      pre: ({ children }) => {
        const child = React.Children.toArray(children)[0];
        const props = React.isValidElement<{ className?: string; children?: React.ReactNode }>(
          child,
        )
          ? child.props
          : {};
        const lang = /language-([\w-]+)/.exec(props.className || "")?.[1];
        const code = toText(props.children).replace(/\n$/, "");
        return <CodeBlock code={code} lang={lang} />;
      },
      table: ({ children }) => (
        <div className={s.tableWrap}>
          <table className={s.mdTable}>{children}</table>
        </div>
      ),
      th: ({ children }) => <th className={s.mdTh}>{children}</th>,
      td: ({ children }) => <td className={s.mdTd}>{children}</td>,
      blockquote: ({ children }) => <blockquote className={s.mdQuote}>{children}</blockquote>,
      hr: () => <hr className={s.mdHr} />,
      img: ({ src, alt, title }) => (
        // eslint-disable-next-line @next/next/no-img-element -- markdown images have unknown sizes
        <img
          className={s.mdImg}
          src={resolveDocImageSrc(typeof src === "string" ? src : undefined)}
          alt={alt ?? ""}
          title={title ?? undefined}
          loading="lazy"
        />
      ),
    }),
    [],
  );

  function follow(id: string) {
    setActive(id);
    setJumpOpen(false);
    window.setTimeout(() => {
      document.getElementById(id)?.focus({ preventScroll: true });
    }, 0);
  }

  const versionList = (
    <ol className={s.indexList}>
      {releases.map((release, i) => (
        <li key={release.id}>
          <a
            href={`#${release.id}`}
            className={active === release.id ? s.indexLinkActive : undefined}
            aria-current={active === release.id ? "true" : undefined}
            onClick={() => follow(release.id)}
          >
            <span className={i === 0 ? s.indexVersionNew : s.indexVersion}>{release.version}</span>
            <span className={s.indexDate} lang={km ? "km" : undefined}>{restLabel(release.rest)}</span>
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <div className={s.layout}>
      <nav className={s.index} aria-label={km ? "កំណែ" : "Versions"}>
        <p className={s.indexTitle} lang={km ? "km" : undefined}>{km ? "កំណែ" : "Versions"}</p>
        {versionList}
      </nav>

      <details
        className={s.jump}
        open={jumpOpen}
        onToggle={(event) => setJumpOpen(event.currentTarget.open)}
      >
        <summary lang={km ? "km" : undefined}>{km ? "រំលងទៅកាន់កំណែ" : "Jump to version"}</summary>
        <div className={s.jumpBody}>{versionList}</div>
      </details>

      <div className={s.releases}>
        {releases.map((release, i) => (
          <article key={release.id} className={s.release} data-newest={i === 0}>
            <h2 id={release.id} tabIndex={-1} className={s.releaseTitle}>
              <span className={i === 0 ? s.versionNew : s.version}>{release.version}</span>
              <span className={s.releaseDate} lang={km ? "km" : undefined}>{restLabel(release.rest)}</span>
              <a
                href={`#${release.id}`}
                className={s.anchor}
                aria-label={km ? `តំណទៅកាន់កំណែ ${release.version}` : `Link to version ${release.version}`}
              >
                #
              </a>
            </h2>
            <div className={s.md} lang={km ? "km" : undefined}>
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
                {shownMarkdown(release)}
              </ReactMarkdown>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
