/**
 * Server-side access to the field-guide flows extracted from the RayuCode
 * Field guide (animation-picture-docx/architecture.html, #flow-data).
 *
 * Import this only from server components / server modules. Client components
 * receive serialized flows from <ChapterFlows>; they must not import this file.
 */
import flows from './fieldGuide.json';
import type { GuideFlow } from './flowTypes';

const ALL_FLOWS = flows as GuideFlow[];

function normalizeSlug(value: unknown): string {
  let raw = String(value == null ? '' : value).trim();
  try {
    raw = decodeURIComponent(raw);
  } catch {
    // Keep the raw string when it is not valid percent-encoding.
  }
  return raw
    .replace(/[?#].*$/, '')
    .replace(/^#/, '')
    .replace(/^\/+/, '')
    .replace(/^docs\//i, '')
    .replace(/\/+$/, '')
    .replace(/\.md$/i, '')
    .toLowerCase();
}

/** Chapter key used by the scene modules: source file without the .md suffix. */
function chapterSlugOf(flow: GuideFlow): string {
  return normalizeSlug(flow.source);
}

/** Every flow in authored order. */
export function getAllGuideFlows(): GuideFlow[] {
  return ALL_FLOWS.slice();
}

/** Flows that belong to a /docs page, keyed by the page slug ("11-remote-ssh-and-bridges"). */
export function getChapterFlows(slug: string): GuideFlow[] {
  const key = normalizeSlug(slug);
  if (!key) return [];
  return ALL_FLOWS.filter((flow) => flow.source && chapterSlugOf(flow) === key);
}

/** Lightweight flow id -> docs chapter slug index, for /docs#<flow-id> deep links. */
export function getFlowIndex(): Record<string, string> {
  const index: Record<string, string> = {};
  for (const flow of ALL_FLOWS) {
    if (flow.id && flow.source) index[flow.id] = chapterSlugOf(flow);
  }
  return index;
}

export interface FlowHashTarget {
  slug: string;
  id: string;
}

/** Resolve "#operations-claude-bridge-flags" (or "operations-claude-bridge-flags") to its docs chapter. */
export function resolveFlowHash(hash: string): FlowHashTarget | null {
  const id = String(hash == null ? '' : hash).trim().replace(/^#/, '');
  if (!id) return null;
  const key = id.toLowerCase();
  const flow = ALL_FLOWS.find((item) => item.id.toLowerCase() === key);
  if (!flow || !flow.source) return null;
  return { slug: chapterSlugOf(flow), id: flow.id };
}
