/**
 * Client-side renderer runtime for the RayuCode Field guide scenes.
 * Adapted from animation-picture-docx/architecture.html (story runtime):
 * scene evaluation helpers, id prefixing, SVG sanitizing/validation, the
 * per-part timeline, and part state application.
 * All scene code is local static data; nothing here evaluates strings.
 */
import artData from './fieldGuideArt.json';
import type { GuideFlow, SceneFn, SceneHelpers, SceneResult } from './flowTypes';

const svgNS = 'http://www.w3.org/2000/svg';

const ART: Record<string, string> = artData as Record<string, string>;

/* ---------- small helpers ---------- */

export function esc(value: unknown): string {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string
  ));
}

export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function pad2(n: number): string {
  return (n < 10 ? '0' : '') + n;
}

function slugId(value: unknown): string {
  return String(value == null ? '' : value).toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/* ---------- chapter routing (source chapter → scene module) ---------- */

const CHAPTER_BY_SOURCE: Record<string, SceneChapter> = {
  '01': 'setup', '02': 'setup', '04': 'setup', '05': 'setup', CHANGELOG: 'setup',
  '09': 'help', '10': 'help', '23': 'help',
  '03': 'network', '11': 'network', '15': 'network', '16': 'network',
  '18': 'finance', '19': 'finance', '20': 'finance', '21': 'finance',
  '07': 'workspace', '08': 'workspace', '17': 'workspace', '22': 'workspace', '24': 'workspace', '25': 'workspace', '31': 'workspace',
  '32': 'media', '33': 'media',
  '06': 'developer', '26': 'developer', '27': 'developer', '28': 'developer', '29': 'developer', '30': 'developer',
};

export type SceneChapter = 'setup' | 'help' | 'network' | 'finance' | 'workspace' | 'media' | 'developer';

export function chapterOf(def: GuideFlow): SceneChapter {
  const key = String((def && def.source) || '').replace(/\.md$/i, '').split('-')[0].toUpperCase();
  return CHAPTER_BY_SOURCE[key] || 'setup';
}

/* ---------- drawing helpers passed to scene modules ---------- */

export function makeHelpers(): SceneHelpers {
  return {
    esc,
    art(icon, x, y, size) {
      const inner = ART[icon];
      const s = Number(size) || 48;
      const px = Number(x) || 0;
      const py = Number(y) || 0;
      const open = '<g class="story-art" transform="translate(' + r2(px) + ' ' + r2(py) + ') scale(' + (s / 96).toFixed(4) + ')" data-state="idle" aria-hidden="true">';
      if (!inner) return open + '<rect width="96" height="96" rx="24" fill="#1b212e" data-state="idle"/></g>';
      return open + inner + '</g>';
    },
    text(x, y, value, size, fill, weight, anchor, mono) {
      const fs = size == null ? 16 : Number(size) || 16;
      const fl = fill || '#eeeff2';
      const fw = weight == null ? 500 : weight;
      const an = anchor || 'start';
      return '<text x="' + r2(Number(x) || 0) + '" y="' + r2(Number(y) || 0) + '" font-size="' + r2(fs) + '" fill="' + esc(fl) + '" font-weight="' + esc(fw) + '"' +
        (an !== 'start' ? ' text-anchor="' + esc(an) + '"' : '') +
        (mono ? ' font-family="Courier New, Courier, monospace"' : '') +
        ' data-state="idle">' + esc(value) + '</text>';
    },
    box(x, y, w, h, fill, r, stroke) {
      const rr = r == null ? 12 : Number(r) || 0;
      const st = stroke || 'none';
      return '<rect x="' + r2(Number(x) || 0) + '" y="' + r2(Number(y) || 0) + '" width="' + r2(Number(w) || 0) + '" height="' + r2(Number(h) || 0) + '" rx="' + r2(rr) + '" fill="' + esc(fill || 'none') + '" stroke="' + esc(st) + '"' +
        (st !== 'none' ? ' stroke-width="1.5"' : '') + ' data-state="idle"/>';
    },
  };
}

/* ---------- SVG string prep + validation ---------- */

function prefixIds(inner: string, prefix: string): string {
  const ids: string[] = [];
  inner.replace(/\sid\s*=\s*"([^"]+)"/g, (m, id: string) => {
    if (ids.indexOf(id) < 0) ids.push(id);
    return m;
  });
  if (!ids.length) return inner;
  ids.sort((a, b) => b.length - a.length);
  for (const id of ids) {
    const safe = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    inner = inner.replace(new RegExp('(\\sid\\s*=\\s*")' + safe + '(")', 'g'), '$1' + prefix + id + '$2');
    inner = inner.replace(new RegExp('url\\(\\s*#\\s*' + safe + '\\s*\\)', 'g'), 'url(#' + prefix + id + ')');
  }
  return inner;
}

function sanitizeScene(s: string): string {
  s = s.replace(/<\s*(script|foreignObject|iframe|object|embed|audio|video|animate|animateTransform|animateMotion|set|style|link|image)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  s = s.replace(/<\s*(script|foreignObject|iframe|object|embed|audio|video|animate|animateTransform|animateMotion|set|style|link|image)\b[^>]*\/?\s*>/gi, '');
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  s = s.replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, '');
  s = s.replace(/\s(xlink:href|href)\s*=\s*("[^"]*"|'[^']*')/gi, '');
  s = s.replace(/<path\b([^>]*)>/gi, (m, attrs: string) => {
    if (/\bdata-state\s*=/.test(attrs)) return m;
    if (/\/\s*$/.test(attrs)) return '<path' + attrs.replace(/\/\s*$/, '') + ' data-state="idle"/>';
    return '<path' + attrs + ' data-state="idle">';
  });
  return s;
}

export function validateScene(inner: string, def: GuideFlow): boolean {
  let probe: SVGSVGElement;
  try {
    probe = document.createElementNS(svgNS, 'svg') as SVGSVGElement;
    probe.innerHTML = inner;
  } catch {
    return false;
  }
  const parts = probe.querySelectorAll('[data-part]');
  if (parts.length !== def.nodes.length) return false;
  const seen: Record<string, boolean> = {};
  for (let i = 0; i < parts.length; i++) {
    const k = parts[i].getAttribute('data-part') || '';
    if (!/^\d+$/.test(k)) return false;
    const idx = parseInt(k, 10);
    if (idx < 0 || idx >= def.nodes.length || seen[idx]) return false;
    seen[idx] = true;
    let p: Node | null = parts[i].parentNode;
    while (p && p !== probe) {
      if ((p as Element).getAttribute && (p as Element).getAttribute('data-part') != null) return false;
      p = p.parentNode;
    }
  }
  return true;
}

/* ---------- outline fallback (keeps every flow usable) ---------- */

export interface BuiltScene {
  kind: string;
  svg: string;
  height: number;
  fallback: boolean;
  error?: Error | null;
}

function fallbackScene(def: GuideFlow, mobile: boolean, u: SceneHelpers): BuiltScene {
  const W = mobile ? 360 : 1080;
  const n = def.nodes.length;
  const top = mobile ? 18 : 26;
  const rowH = mobile ? 88 : 66;
  const H = top + n * rowH + (mobile ? 16 : 22);
  const out: string[] = [];
  def.nodes.forEach((nd, i) => {
    const y = top + i * rowH;
    const x = mobile ? 14 : 40;
    const w = W - x * 2;
    const h = rowH - 10;
    const tx = x + (mobile ? 54 : 66);
    out.push('<g data-part="' + i + '">');
    out.push(u.box(x, y, w, h, '#1a1b1f', 16, '#303238'));
    out.push('<rect class="story-accent" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="16" fill="none" stroke="#63a8ff" stroke-width="1.5" data-state="idle"/>');
    out.push(u.text(x + (mobile ? 16 : 20), y + h / 2 + 6, pad2(i + 1), mobile ? 15 : 18, '#63a8ff', 700, 'start', true));
    out.push(u.text(tx, y + (mobile ? 32 : 24), nd.title, mobile ? 15 : 19, '#eeeff2', 700));
    if (nd.subtitle) out.push(u.text(tx, y + (mobile ? 53 : 44), nd.subtitle, mobile ? 12.5 : 13.5, '#acb1ba', 500, 'start', true));
    out.push('</g>');
  });
  return { kind: 'outline fallback', svg: out.join(''), height: H, fallback: true };
}

/* ---------- plain-language help used only for authored part pacing ---------- */

const STORY_HELP: Record<string, string[]> = {
  api: [
    'Send the key with each request. Keep it on your server, out of browser code.',
    'Choose this endpoint when your app needs a standard back-and-forth chat reply.',
    'When your application already uses the Anthropic Messages format, send requests here.',
    'Choose this endpoint when the task is to generate images rather than text.',
    'Choose this endpoint when your app needs a spoken version of text.',
    'Choose this endpoint when your app needs to look up which models are available.',
  ],
  install: [
    'Choose the platform you use. You only need one installer.',
    'Pick this path on macOS or Linux when you want the rayu command-line tool installed with a single shell command.',
    'Pick this path on Windows when you want the rayu command-line tool installed from PowerShell.',
    'Pick this path when you prefer a desktop app from rayucode.com/download instead of installing through a terminal.',
    'Pick this path when you want RayuCode inside VS Code as an extension.',
    'Pick this path when you want to compile RayuCode yourself with Cargo instead of using an installer.',
  ],
  bug: [
    'Start here: /support fills in the diagnostic details for you inside the terminal interface, so you do not have to gather them by hand.',
    'Run the doctor command when you need a JSON bundle of diagnostics that you can attach or hand over.',
    'Use /feedback to submit the report itself. Check the report for sensitive information before sharing it.',
    'If the report needs a conversation, reach support at the email address shown here.',
  ],
  version: [
    'Run this first when you need to know which rayu release is currently installed; adding --json gives you the same details as JSON.',
    'rayu update moves you to the newest release on the release channel you already follow, such as stable or preview.',
    'Each update is verified with a SHA-256 check.',
    'Add the channel flag when you deliberately want to switch between stable and preview releases.',
    'You can update from inside the terminal interface instead of leaving the session.',
  ],
};

function helpFor(def: GuideFlow, i: number): string {
  const custom = STORY_HELP[def.id];
  if (custom && typeof custom[i] === 'string' && custom[i]) return custom[i];
  return '';
}

/* ---------- explicit sequential timeline (one active part at a time) ---------- */

export interface TimelinePart {
  id: string;
  part: number;
  startMs: number;
  durationMs: number;
  title: string;
}

export interface FlowTimeline {
  parts: TimelinePart[];
  total: number;
  holdMs: number;
  cycleEnd: number;
}

export function buildTimeline(def: GuideFlow): FlowTimeline {
  const parts: TimelinePart[] = [];
  let t = 0;
  (def.nodes || []).forEach((nd, i) => {
    const len = String(nd.title || '').length + String(nd.subtitle || '').length + String(helpFor(def, i) || '').length;
    const dur = Math.round(clamp(2300 + len * 24, 2600, 4600) / 100) * 100;
    parts.push({ id: 'part-' + i, part: i, startMs: t, durationMs: dur, title: nd.title || ('Part ' + (i + 1)) });
    t += dur;
  });
  const holdMs = 1500;
  return { parts, total: t, holdMs, cycleEnd: t + holdMs };
}

export function slotAt(timeline: FlowTimeline, t: number): number {
  const ps = timeline.parts;
  if (t < 0 || t >= timeline.total) return -1;
  for (let i = 0; i < ps.length; i++) {
    if (t >= ps[i].startMs && t < ps[i].startMs + ps[i].durationMs) return i;
  }
  return -1;
}

/* ---------- scene evaluation ---------- */

export function buildScene(
  def: GuideFlow,
  mobile: boolean,
  fn: SceneFn | null | undefined,
): BuiltScene {
  const u = makeHelpers();
  const chapter = chapterOf(def);
  let out: SceneResult | null = null;
  let err: Error | null = null;
  if (typeof fn === 'function') {
    try { out = fn(def, !!mobile, u); } catch (e) { err = e instanceof Error ? e : new Error(String(e)); }
  } else {
    err = new Error('No story module for chapter "' + chapter + '"');
  }
  if (err && typeof console !== 'undefined' && console.warn) console.warn('[field-guide] scene failed', def.id, chapter, err);
  if (!out || typeof out.svg !== 'string' || !out.svg.replace(/\s+/g, '')) {
    const fb = fallbackScene(def, mobile, u);
    fb.error = err;
    return fb;
  }
  let inner = prefixIds(String(out.svg), 'st' + slugId(def.id) + '-');
  inner = sanitizeScene(inner);
  if (!validateScene(inner, def)) {
    if (typeof console !== 'undefined' && console.warn) console.warn('[field-guide] scene contract mismatch (data-part), using fallback', def.id, chapter);
    const fb2 = fallbackScene(def, mobile, u);
    fb2.error = err || new Error('data-part contract mismatch');
    return fb2;
  }
  let h = Number(out.height != null ? out.height : out.h);
  if (!isFinite(h) || h <= 0) h = mobile ? 680 : 480;
  h = Math.round(clamp(h, mobile ? 320 : 300, mobile ? 1500 : 1000));
  return { kind: String(out.kind || 'scene').slice(0, 64), svg: inner, height: h, fallback: false, error: err };
}

/* ---------- drive part states from one normalized progress value ---------- */

export function applySceneProgress(
  svg: SVGSVGElement | null,
  partEls: Element[],
  timeline: FlowTimeline,
  progress: number,
): void {
  if (!svg) return;
  const clamped = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
  const t = clamped >= 1 ? timeline.cycleEnd : clamped * timeline.cycleEnd;
  let complete = t >= timeline.total;
  let idx = -1;
  if (!complete) {
    idx = slotAt(timeline, t);
    if (idx < 0) { complete = t >= timeline.total; }
  }
  for (let i = 0; i < partEls.length; i++) {
    const g = partEls[i];
    if (!g) continue;
    const st = complete ? 'done' : i < idx ? 'done' : i === idx ? 'active' : 'idle';
    if (g.getAttribute('data-state') !== st) g.setAttribute('data-state', st);
  }
  svg.setAttribute('data-phase', complete ? 'complete' : 'run');
}

export function collectParts(svg: SVGSVGElement, count: number): Element[] {
  const map: Record<number, Element> = {};
  const found = svg.querySelectorAll('[data-part]');
  for (let i = 0; i < found.length; i++) {
    const k = parseInt(found[i].getAttribute('data-part') || '', 10);
    if (!isNaN(k)) map[k] = found[i];
  }
  const list: Element[] = [];
  for (let p = 0; p < count; p++) {
    if (map[p]) list[p] = map[p];
  }
  return list;
}
