/**
 * Lazy scene-module map: only the chapter needed by the flow on screen is
 * loaded into the client bundle. Scene modules are static local files adapted
 * from the RayuCode Field guide (window.__STORY_SCENES / overrides).
 */
import type { GuideFlow, SceneFn } from './flowTypes';
import { chapterOf, type SceneChapter } from './flowSceneRuntime';

const CHAPTER_LOADERS: Record<SceneChapter, () => Promise<{ default: SceneFn }>> = {
  setup: () => import('./flowScenes/setup'),
  help: () => import('./flowScenes/help'),
  network: () => import('./flowScenes/network'),
  finance: () => import('./flowScenes/finance'),
  workspace: () => import('./flowScenes/workspace'),
  media: () => import('./flowScenes/media'),
  developer: () => import('./flowScenes/developer'),
};

const OVERRIDE_IDS = new Set(['api', 'services-worked-charge-example']);

export function isOverrideFlow(id: string): boolean {
  return OVERRIDE_IDS.has(id);
}

export async function loadSceneFn(flow: GuideFlow): Promise<SceneFn | null> {
  if (isOverrideFlow(flow.id)) {
    const mod = await import('./flowScenes/overrides');
    const table = mod.default as Record<string, SceneFn>;
    return table[flow.id] || null;
  }
  const loader = CHAPTER_LOADERS[chapterOf(flow)] || CHAPTER_LOADERS.setup;
  const mod = await loader();
  return mod.default as SceneFn;
}
