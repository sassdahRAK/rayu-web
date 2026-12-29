import { extractHeadings, type Heading } from "../docs/docText";

export interface ChangelogRelease {
  /** Canonical GitHub-style anchor id, identical to the old h2 ids. */
  id: string;
  version: string;
  /** Date and optional channel note, e.g. "2026-11-18 (Beta)". */
  rest: string;
  /** Release markdown without its "## version - date" heading line. */
  markdown: string;
}

/** Splits "2.2.17 - 2026-10-17 (Beta)" into version and the rest. */
function splitRelease(text: string): [string, string] | null {
  const match = /^\s*v?(\d+\.\d+(?:\.\d+)?\S*)\s+[-–—]\s+(.+)$/.exec(text);
  return match ? [match[1], match[2]] : null;
}

/**
 * Splits the changelog markdown into releases on its "## version - date"
 * headings. Headings, ids and release facts come only from the fetched docs
 * source; nothing is invented here. Body text before the first release (the
 * document title) is dropped because the page supplies its own header.
 */
export function parseChangelog(markdown: string): ChangelogRelease[] {
  const lines = markdown.split("\n");
  const releaseHeadings = extractHeadings(markdown)
    .filter((heading) => heading.depth === 2)
    .map((heading) => ({ heading, parts: splitRelease(heading.text) }))
    .filter(
      (item): item is { heading: Heading; parts: [string, string] } => item.parts !== null,
    );

  return releaseHeadings.map(({ heading, parts }, index) => {
    const start = heading.line; // 1-based heading line; body begins on the next line
    const next = releaseHeadings[index + 1];
    const end = next ? next.heading.line - 1 : lines.length;
    return {
      id: heading.id,
      version: parts[0],
      rest: parts[1],
      markdown: lines.slice(start, end).join("\n").trim(),
    };
  });
}
