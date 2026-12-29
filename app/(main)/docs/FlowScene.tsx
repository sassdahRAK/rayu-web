'use client';

/**
 * Renders one authentic RayuCode Field guide scene for a flow at a seek
 * position. The parent (ChapterFlows) owns the heading, controls and clock;
 * this component is a pure function of `flow` and `progress` (0 = start of
 * the reveal, 1 = complete). The svg is the root element: no host wrapper —
 * FlowPicker's scroll canvas sits directly around it.
 */
import { useEffect, useRef, useState } from 'react';
import styles from './FlowScene.module.css';
import type { GuideFlow } from './flowTypes';
import { useRelayLang, type RelayLang } from '../components/relayLang';
import {
  applySceneProgress,
  buildScene,
  buildTimeline,
  chapterOf,
  collectParts,
  type FlowTimeline,
} from './flowSceneRuntime';
import { loadSceneFn } from './flowSceneLoader';
import { loadSceneKm, localizeSceneSvg, type SceneKmMap } from './sceneKm';

interface BuiltView {
  flowId: string;
  svg: string;
  height: number;
  kind: string;
  mobile: boolean;
  lang: RelayLang;
  kmMap: SceneKmMap | null;
}

const MOBILE_BREAKPOINT = 700;

export default function FlowScene({ flow, progress }: { flow: GuideFlow; progress: number }) {
  const [lang] = useRelayLang();
  const svgRef = useRef<SVGSVGElement>(null);
  const partsRef = useRef<Element[]>([]);
  const timelineRef = useRef<FlowTimeline>(buildTimeline(flow));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [mobile, setMobile] = useState<boolean | null>(null);
  const [view, setView] = useState<BuiltView | null>(null);

  /* measure the svg host; switch to the 360-wide scene art under 700px */
  useEffect(() => {
    const host = svgRef.current;
    if (!host) return;
    const measure = () => {
      const w =
        host.getBoundingClientRect().width ||
        host.clientWidth ||
        (typeof window !== 'undefined' ? window.innerWidth : 1080) ||
        1080;
      setMobile(w < MOBILE_BREAKPOINT);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  /* build the scene whenever the flow, viewport class or language changes */
  useEffect(() => {
    if (mobile === null) return;
    let cancelled = false;
    let kmMap: SceneKmMap | null = null;
    setView(null);
    (async () => {
      let fn = null;
      try {
        fn = await loadSceneFn(flow);
      } catch (err) {
        if (typeof console !== 'undefined' && console.warn) console.warn('[field-guide] scene module failed to load', flow.id, err);
      }
      if (lang === 'km') {
        try {
          kmMap = await loadSceneKm(chapterOf(flow));
        } catch (err) {
          if (typeof console !== 'undefined' && console.warn) console.warn('[field-guide] scene Khmer map failed to load', flow.id, err);
        }
      }
      if (cancelled) return;
      const built = buildScene(flow, mobile, fn);
      if (cancelled) return;
      setView({ flowId: flow.id, svg: built.svg, height: built.height, kind: built.kind, mobile, lang, kmMap });
    })().catch((err) => {
      if (cancelled) return;
      if (typeof console !== 'undefined' && console.warn) console.warn('[field-guide] scene build failed', flow.id, err);
      const built = buildScene(flow, mobile, null);
      if (cancelled) return;
      setView({ flowId: flow.id, svg: built.svg, height: built.height, kind: built.kind, mobile, lang, kmMap });
    });
    return () => { cancelled = true; };
  }, [flow, mobile, lang]);

  const activeView = view && view.flowId === flow.id && view.mobile === mobile && view.lang === lang ? view : null;

  /* mount the SVG scene, apply the chapter's Khmer phrases, restore seek state */
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    if (!activeView) {
      if (svg.firstChild) svg.innerHTML = '';
      partsRef.current = [];
      return;
    }
    const W = activeView.mobile ? 360 : 1080;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + activeView.height);
    svg.setAttribute('data-kind', activeView.kind);
    svg.setAttribute('data-viewport', activeView.mobile ? 'mobile' : 'desktop');
    svg.innerHTML = '<g class="story-scene" font-family="Arial, Helvetica, sans-serif">' + activeView.svg + '</g>';
    let alive = true;
    let fit: (() => void) | null = null;
    if (activeView.lang === 'km' && activeView.kmMap) {
      fit = localizeSceneSvg(svg, activeView.kmMap);
      if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (alive && svg.isConnected && fit) fit();
        }).catch(() => { /* keep the initial fit */ });
      }
    }
    const timeline = buildTimeline(flow);
    timelineRef.current = timeline;
    const parts = collectParts(svg, flow.nodes.length);
    partsRef.current = parts;
    applySceneProgress(svg, parts, timeline, progressRef.current);
    return () => { alive = false; };
  }, [activeView, flow]);

  /* seek: update part states without rebuilding the SVG */
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !activeView) return;
    applySceneProgress(svg, partsRef.current, timelineRef.current, progress);
  }, [progress, activeView]);

  const label = flow.summary ? flow.title + '. ' + flow.summary : flow.title;

  return (
    <svg
      ref={svgRef}
      className={styles.stage}
      data-flow-id={flow.id}
      data-chapter={chapterOf(flow)}
      data-lang={lang}
      data-ready={activeView ? 'true' : 'false'}
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid meet"
    />
  );
}
