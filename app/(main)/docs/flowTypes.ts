/** A single boxed step in a field-guide flow diagram. */
export interface GuideFlowNode {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
}

/** One timed edge/step in the flow's authored timeline. */
export interface GuideFlowStep {
  id: string;
  from: string | null;
  to: string;
  startMs: number;
  durationMs: number;
  status?: string;
  progress?: number[];
}

/** One illustrated flow, extracted verbatim from the RayuCode Field guide. */
export interface GuideFlow {
  id: string;
  title: string;
  summary: string;
  /** Source markdown filename, e.g. "11-remote-ssh-and-bridges.md". */
  source: string;
  group: string;
  layout: string;
  nodes: GuideFlowNode[];
  steps: GuideFlowStep[];
  timelineEnd: number;
  cycleEnd: number;
}

/** Drawing helpers passed to a hand-composed chapter scene module. */
export interface SceneHelpers {
  esc: (value: unknown) => string;
  art: (icon: string, x: number, y: number, size?: number) => string;
  text: (
    x: number,
    y: number,
    value: unknown,
    size?: number,
    fill?: string,
    weight?: number,
    anchor?: string,
    mono?: boolean,
  ) => string;
  box: (
    x: number,
    y: number,
    w: number,
    h: number,
    fill?: string,
    r?: number,
    stroke?: string,
  ) => string;
}

export interface SceneResult {
  kind?: string;
  svg?: string;
  height?: number;
  /** Some chapter modules return `h` and are normalized by their wrapper. */
  h?: number;
}

/** A chapter scene: pure SVG string generator for a flow at one viewport size. */
export type SceneFn = (def: GuideFlow, mobile: boolean, helpers: SceneHelpers) => SceneResult;
