/**
 * Khmer phrase maps for the Field guide chapter scene artwork.
 *
 * The chapter scene modules emit English SVG text with fixed layout widths.
 * This module loads the hand-authored Khmer map for one chapter and swaps
 * exact SVG text phrases in the mounted DOM (textContent only, never markup).
 * The Khmer face is the self-hosted Kantumruy Pro from /brand, and overflowing
 * lines are fitted back into the original English line box.
 */
import type { SceneChapter } from './flowSceneRuntime';

export type SceneKmMap = Record<string, string>;

const KM_LOADERS: Record<SceneChapter, () => Promise<{ default: SceneKmMap }>> = {
  setup: () => import('./sceneKm.setup.json'),
  help: () => import('./sceneKm.help.json'),
  network: () => import('./sceneKm.network.json'),
  finance: () => import('./sceneKm.finance.json'),
  workspace: () => import('./sceneKm.workspace.json'),
  media: () => import('./sceneKm.media.json'),
  developer: () => import('./sceneKm.developer.json'),
};

const mapCache = new Map<SceneChapter, SceneKmMap>();

export async function loadSceneKm(chapter: SceneChapter): Promise<SceneKmMap> {
  const cached = mapCache.get(chapter);
  if (cached) return cached;
  const mod = await KM_LOADERS[chapter]();
  const map = (mod && mod.default) || {};
  mapCache.set(chapter, map);
  return map;
}

const SCENE_KM_FONT = "'Kantumruy Pro', 'Noto Sans Khmer', Arial, Helvetica, sans-serif";
const MIN_SCALE = 0.62;
const MIN_PX = 6.8;

interface FitItem {
  el: SVGTextElement;
  width: number;
  size: number;
  min: number;
}

/**
 * Swap every exact match of `map` into the scene's `<text>` nodes. Returns a
 * fit function (also scheduled after fonts load) that keeps each translated
 * line inside the width of the English line it replaced.
 */
export function localizeSceneSvg(svg: SVGSVGElement, map: SceneKmMap): () => void {
  const items: FitItem[] = [];
  const nodes = svg.querySelectorAll<SVGTextElement>('text');
  for (const el of Array.from(nodes)) {
    const key = el.textContent ?? '';
    if (!Object.prototype.hasOwnProperty.call(map, key)) continue;
    const km = map[key];
    if (!km || km === key) continue;
    let width = 0;
    try {
      width = el.getComputedTextLength();
    } catch {
      width = 0;
    }
    const size = parseFloat(el.getAttribute('font-size') || '') || 16;
    el.textContent = km;
    el.setAttribute('lang', 'km');
    el.setAttribute('data-km', '1');
    el.setAttribute('font-family', SCENE_KM_FONT);
    el.removeAttribute('letter-spacing');
    items.push({ el, width, size, min: Math.min(size, Math.max(MIN_PX, size * MIN_SCALE)) });
  }

  const fit = () => {
    for (const item of items) {
      const { el, width, size, min } = item;
      if (!el.isConnected || !(width > 0)) continue;
      try {
        let measured = el.getComputedTextLength();
        if (!(measured > width * 1.02)) {
          el.removeAttribute('textLength');
          el.removeAttribute('lengthAdjust');
          continue;
        }
        const cur = parseFloat(el.getAttribute('font-size') || '') || size;
        const next = Math.max(min, (cur * width * 1.02) / measured);
        el.setAttribute('font-size', String(Math.round(next * 100) / 100));
        measured = el.getComputedTextLength();
        if (measured > width * 1.06 && next <= min + 0.01) {
          el.setAttribute('textLength', String(Math.round(width * 100) / 100));
          el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        } else {
          el.removeAttribute('textLength');
          el.removeAttribute('lengthAdjust');
        }
      } catch {
        /* measurement unavailable — leave the original size */
      }
    }
  };

  fit();
  return fit;
}
