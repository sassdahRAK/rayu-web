/*
 * <rayu-lesson lesson="02-quickstart"> — RayuCode Lessons player.
 *
 * Self-contained custom element (shadow DOM, styles in JS).
 * Depends on two globals provided alongside this file:
 *   window.RayuLessons   — [{ slug, title, group, heading, summary, steps: [{ title, caption, ... }] }]
 *   window.createRayuStage(container) -> draw(stepObject, progress, index, reducedMotion)
 *
 * Brand fonts and tokens (--rayu-heading, --rayu-body) are loaded by brand/brand.css.
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || typeof customElements === 'undefined' || customElements.get('rayu-lesson')) return;

  const STEP_SECONDS = 11;
  const RM_DWELL = 4.2;
  const SPEEDS = [1, 1.25, 1.5, 2, 0.75];
  const RM_QUERY = '(prefers-reduced-motion: reduce)';

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const pad2 = (n) => String(n).padStart(2, '0');
  const fmtClock = (sec) => {
    const s = Math.max(0, Math.floor(sec + 1e-4));
    return Math.floor(s / 60) + ':' + pad2(s % 60);
  };
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  const outline = (inner, sw) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.9) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';

  const ICONS = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.3 5.2c-.66-.4-1.5.08-1.5.85v11.9c0 .77.84 1.25 1.5.85l10-5.95c.63-.37.63-1.28 0-1.65l-10-6Z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.3" y="5" width="4.1" height="14" rx="1.2" fill="currentColor"/><rect x="13.6" y="5" width="4.1" height="14" rx="1.2" fill="currentColor"/></svg>',
    replay: outline('<path d="M5.2 12a6.8 6.8 0 1 0 2-4.8"/><path d="M5 4.6v3.7h3.7"/>', 1.9),
    expand: outline('<path d="M9 4.5H4.5V9"/><path d="M15 4.5h4.5V9"/><path d="M9 19.5H4.5V15"/><path d="M15 19.5h4.5V15"/>', 1.9),
    shrink: outline('<path d="M4.5 9H9V4.5"/><path d="M19.5 9H15V4.5"/><path d="M4.5 15H9v4.5"/><path d="M19.5 15H15v4.5"/>', 1.9),
    arrowLeft: outline('<path d="M19 12H5.4"/><path d="m11 6-6 6 6 6"/>', 1.9),
    arrowRight: outline('<path d="M5 12h13.6"/><path d="m13 6 6 6-6 6"/>', 1.9)
  };

  const CSS = `
:host{
  --paper:#FAF6EE;--paper-2:#F4EDE1;--card:#FFFCF6;--ink:#17140F;--ink-2:#5D5549;--ink-3:#7B7060;
  --line:#E5DBC9;--line-2:#D4C7B1;--accent:#ED591E;--accent-deep:#B33E0E;--accent-soft:#FBE7D9;--peach:#F8DFCB;
  --display:var(--rayu-heading,ui-sans-serif,system-ui,sans-serif);
  --sans:var(--rayu-body,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif);
  --mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;
  display:block;color:var(--ink);font-family:var(--sans);font-weight:400;font-size:16px;line-height:1.5;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none !important}
button{font:inherit;color:inherit}
:where(button,input):focus-visible{outline:2px solid var(--ink);outline-offset:2px}

.lesson{display:block}
.lesson.is-empty .hero,.lesson.is-empty .layout{display:none}
:host([embedded]) .hero{display:none}
:host([embedded]) .pager{display:none}
:host([embedded]) .layout{grid-template-columns:minmax(0,1fr);gap:26px}

/* ---------- Hero ---------- */
.hero{margin:0 0 clamp(18px,2.6vh,26px)}
.crumb{display:flex;align-items:center;flex-wrap:wrap;gap:0 8px;margin:0;min-height:20px;font-size:13px;line-height:1.4;color:var(--ink-2)}
.crumb-mark{width:7px;height:7px;border-radius:2px;background:var(--accent);flex:0 0 auto;margin-right:2px}
.crumb-group{font-weight:700;color:var(--ink-2);letter-spacing:.004em}
.crumb-sep{color:var(--line-2)}
.crumb-lesson{color:var(--ink-3)}
.crumb-lesson b{font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums}
.crumb-meta{margin-left:auto;color:var(--ink-3);font-size:12.5px;white-space:nowrap}
.title{margin:9px 0 0;font-family:var(--display);font-weight:400;font-size:clamp(2.15rem,1.15rem + 2.9vw,3.45rem);line-height:1.04;letter-spacing:-.018em;color:var(--ink);text-wrap:balance}
.summary{margin:10px 0 0;max-width:64ch;font-size:16px;line-height:1.58;color:var(--ink-2);text-wrap:pretty}
.summary[hidden]{display:none}

/* ---------- Layout ---------- */
.layout{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(280px,1fr);gap:clamp(26px,3.6vw,44px);align-items:start}
.watch{min-width:0}

/* ---------- Stage + player ---------- */
.screen{position:relative;border-radius:24px;overflow:hidden;background:var(--peach);border:1px solid rgba(150,104,70,.22);box-shadow:0 28px 52px -36px rgba(92,54,24,.5),0 3px 10px -6px rgba(92,54,24,.16);isolation:isolate}
.stage{position:relative;width:100%;aspect-ratio:1.72 / 1;background:var(--peach);overflow:hidden}
.stage-note{position:absolute;inset:0;margin:0;padding:24px;display:grid;place-items:center;text-align:center;font-size:13.5px;color:#7A5236}

.bar{position:relative;display:flex;align-items:center;gap:8px;height:58px;padding:0 12px;background:var(--card);border-top:1px solid rgba(150,104,70,.16)}
.ctl{flex:0 0 auto;display:inline-grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--ink-2);cursor:pointer;transition:background-color .16s ease,color .16s ease,transform .12s ease}
.ctl:hover{background:var(--paper-2);color:var(--ink)}
.ctl:active{transform:scale(.94)}
.ctl svg{display:block;width:17px;height:17px}
.ctl.play{width:38px;height:38px;background:var(--accent);color:#FFFFFF;box-shadow:0 2px 7px -1px rgba(179,62,14,.5),inset 0 1px 0 rgba(255,255,255,.24)}
.ctl.play:hover{background:#DB4F16;color:#FFFFFF}
.ctl.play svg{width:17px;height:17px}
.ctl.play[data-icon="play"] svg{margin-left:2px}

.seek-wrap{position:relative;flex:1 1 48px;min-width:44px;height:28px;display:flex;align-items:center;margin:0 2px}
.seek-ticks{position:absolute;inset:0;pointer-events:none}
.seek-ticks span{position:absolute;top:50%;width:2px;height:9px;margin-top:-4.5px;border-radius:2px;background:rgba(116,94,66,.3);transform:translateX(-50%)}
.seek{-webkit-appearance:none;appearance:none;position:relative;z-index:1;width:100%;height:28px;margin:0;padding:0;background:transparent;cursor:pointer;--fill:0%}
.seek::-webkit-slider-runnable-track{height:4px;border-radius:99px;background:linear-gradient(to right,var(--accent) 0,var(--accent) var(--fill),#E4D8C4 var(--fill),#E4D8C4 100%)}
.seek::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;margin-top:-4.5px;border-radius:50%;background:var(--accent);border:2px solid var(--card);box-shadow:0 1px 4px rgba(80,40,10,.38);transition:transform .14s ease}
.seek:hover::-webkit-slider-thumb{transform:scale(1.12)}
.seek::-moz-range-track{height:4px;border-radius:99px;background:#E4D8C4}
.seek::-moz-range-progress{height:4px;border-radius:99px;background:var(--accent)}
.seek::-moz-range-thumb{width:10px;height:10px;border-radius:50%;background:var(--accent);border:2px solid var(--card);box-shadow:0 1px 4px rgba(80,40,10,.38)}
.seek:focus-visible{outline:2px solid var(--ink);outline-offset:2px;border-radius:99px}

.time{flex:0 0 auto;min-width:74px;text-align:center;font-family:var(--mono);font-size:11.5px;letter-spacing:-.01em;color:var(--ink-3);white-space:nowrap;font-variant-numeric:tabular-nums;user-select:none}
.time b{font-weight:400;color:var(--ink)}
.speed{flex:0 0 auto;height:28px;min-width:44px;padding:0 8px;border-radius:999px;border:1px solid var(--line-2);background:#FFFDF8;color:var(--ink-2);font-family:var(--sans);font-weight:700;font-size:11.5px;line-height:1;letter-spacing:.01em;cursor:pointer;font-variant-numeric:tabular-nums;transition:color .16s ease,border-color .16s ease,background-color .16s ease}
.speed:hover{color:var(--ink);border-color:var(--ink-3);background:#FFFFFF}

/* Fullscreen */
.screen:fullscreen,.screen:-webkit-full-screen{width:100vw;height:100vh;max-width:none;display:flex;flex-direction:column;border:0;border-radius:0;background:var(--peach);box-shadow:none}
.screen:fullscreen .stage,.screen:-webkit-full-screen .stage{flex:1 1 auto;height:auto;min-height:0;aspect-ratio:auto}
.screen:fullscreen .bar,.screen:-webkit-full-screen .bar{flex:0 0 auto;height:64px;gap:10px;padding:0 max(18px,env(safe-area-inset-left))}
.screen::backdrop,.screen:-webkit-full-screen::backdrop{background:var(--peach)}
.screen.is-pseudo-fs{position:fixed;inset:0;z-index:2147483000;width:100vw;height:100vh;height:100dvh;max-width:none;display:flex;flex-direction:column;border:0;border-radius:0;background:var(--peach);box-shadow:none}
.screen.is-pseudo-fs .stage{flex:1 1 auto;height:auto;min-height:0;aspect-ratio:auto}
.screen.is-pseudo-fs .bar{flex:0 0 auto;height:64px;gap:10px;padding:0 max(18px,env(safe-area-inset-left))}
.fs-exit{position:absolute;top:14px;right:14px;z-index:6;display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px 0 10px;border:0;border-radius:999px;background:rgba(23,20,15,.86);color:#FFFDF9;font-family:var(--sans);font-weight:700;font-size:12px;line-height:1;letter-spacing:.01em;cursor:pointer;box-shadow:0 6px 16px -6px rgba(48,27,10,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:background-color .16s ease}
.fs-exit:hover{background:var(--ink)}
.fs-exit svg{display:block;width:14px;height:14px}

/* ---------- Steps column ---------- */
.side{min-width:0}
.side-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding-bottom:11px;border-bottom:1px solid var(--line)}
.side-head h2{margin:0;font-family:var(--display);font-weight:400;font-size:19px;line-height:1.2;letter-spacing:-.008em;color:var(--ink)}
.counter{font-family:var(--mono);font-size:11.5px;color:var(--ink-3);font-variant-numeric:tabular-nums;white-space:nowrap}
.counter b{font-weight:400;color:var(--accent-deep)}

.steps{list-style:none;margin:6px 0 0;padding:0}
.steps li{position:relative}
.step{position:relative;display:grid;grid-template-columns:32px minmax(0,1fr);column-gap:14px;align-items:start;width:100%;margin:0;padding:8px 6px 8px 0;border:0;border-radius:12px;background:transparent;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.seg{position:absolute;left:15px;top:24px;bottom:-24px;width:2px;border-radius:2px;background:var(--line-2);overflow:hidden;pointer-events:none;z-index:0}
.seg-fill{display:block;width:100%;height:0%;background:var(--accent);border-radius:2px}
.disc{position:relative;z-index:1;width:32px;height:32px;display:grid;place-items:center;border-radius:50%;background:var(--paper);border:1.5px solid var(--line-2);color:var(--ink-3);font-family:var(--display);font-size:14px;line-height:1;letter-spacing:0;transition:background-color .22s ease,border-color .22s ease,color .22s ease,box-shadow .22s ease}
.step:hover .disc{border-color:var(--ink-3);color:var(--ink)}
.steps li.is-done .disc{background:#F7D8C2;border-color:#EFC2A2;color:#93330A}
.steps li.is-active .disc{background:var(--accent);border-color:var(--accent);color:var(--ink);box-shadow:0 4px 12px -5px rgba(179,62,14,.65)}
.step-text{display:block;min-width:0;padding-top:4px}
.step-title{display:block;font-family:var(--display);font-weight:400;font-size:16px;line-height:1.32;letter-spacing:-.004em;color:var(--ink-2);transition:color .2s ease}
.step:hover .step-title,.steps li.is-done .step-title,.steps li.is-active .step-title{color:var(--ink)}
.cap{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .34s cubic-bezier(.25,.7,.25,1),opacity .26s ease}
.cap-inner{display:block;overflow:hidden;min-height:0}
.steps li.is-active .cap{grid-template-rows:1fr;opacity:1}
.cap-text{display:block;max-width:42ch;padding:5px 0 3px;font-family:var(--sans);font-size:13.5px;line-height:1.52;color:var(--ink-2);text-wrap:pretty}

/* Pager */
.pager{margin-top:24px;border-top:1px solid var(--line);display:grid;grid-template-columns:minmax(0,1fr)}
.page-btn{display:flex;align-items:center;gap:12px;width:100%;min-width:0;max-width:100%;margin:0;padding:13px 2px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent;text-align:left;cursor:pointer;color:var(--ink);-webkit-tap-highlight-color:transparent}
.page-btn.next{justify-content:flex-end;text-align:right}
.page-btn:last-child{border-bottom:0;padding-bottom:4px}
.page-btn:disabled{opacity:.36;cursor:default}
.page-arrow{flex:0 0 auto;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:1px solid var(--line-2);color:var(--ink-2);transition:background-color .18s ease,color .18s ease,border-color .18s ease,transform .18s ease}
.page-arrow svg{display:block;width:15px;height:15px}
.page-btn:not(:disabled):hover .page-arrow{background:var(--ink);border-color:var(--ink);color:var(--paper)}
.page-btn.prev:not(:disabled):hover .page-arrow{transform:translateX(-2px)}
.page-btn.next:not(:disabled):hover .page-arrow{transform:translateX(2px)}
.page-text{flex:1 1 auto;min-width:0;max-width:100%;overflow:hidden;display:flex;flex-direction:column;gap:2px}
.page-label{font-size:11.5px;font-weight:700;line-height:1.4;color:var(--ink-3);letter-spacing:.012em}
.page-title{display:block;max-width:100%;font-family:var(--display);font-weight:400;font-size:15.5px;line-height:1.3;letter-spacing:-.004em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.page-btn:not(:disabled):hover .page-label{color:var(--accent-deep)}

/* Fallback */
.fallback{max-width:58ch;padding:clamp(26px,6vh,56px) 0}
.fallback-title{margin:0 0 10px;font-family:var(--display);font-weight:400;font-size:clamp(1.9rem,1.2rem + 2vw,2.7rem);line-height:1.08;letter-spacing:-.015em;color:var(--ink)}
.fallback-text{margin:0 0 18px;font-size:15.5px;line-height:1.6;color:var(--ink-2)}
.fallback-btn{height:38px;padding:0 16px;border-radius:999px;border:1px solid var(--line-2);background:var(--card);font-weight:700;font-size:13.5px;color:var(--ink);cursor:pointer}
.fallback-btn:hover{border-color:var(--ink)}

/* ---------- Responsive ---------- */
@media (max-width:940px){
  .layout{grid-template-columns:minmax(0,1fr);gap:26px}
  .stage{aspect-ratio:1.8 / 1}
  .pager{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 22px;margin-top:22px}
  .page-btn,.page-btn:last-child{border-bottom:0;padding:13px 0}
  .page-btn.next{border-left:1px solid var(--line);padding-left:20px}
}
@media (max-width:600px){
  .stage{aspect-ratio:1.6 / 1}
  .crumb-meta{display:none}
  .title{margin-top:8px}
  .summary{font-size:15px;line-height:1.55}
  .screen{border-radius:20px}
  .bar{height:58px;padding:0 8px;gap:3px}
  .ctl{width:34px;height:34px}
  .ctl.play{width:38px;height:38px}
  .speed{min-width:40px;padding:0 6px;font-size:11px;height:30px}
  .time{font-size:10.8px;min-width:68px}
  .seek-wrap{margin:0;min-width:40px}
  .seek-ticks{display:none}
  .pager{gap:0 16px}
  .page-btn.next{padding-left:14px}
  .page-arrow{width:30px;height:30px}
}
@media (max-width:520px){
  .pager{grid-template-columns:minmax(0,1fr);gap:0}
  .page-btn,.page-btn:last-child{border-bottom:1px solid var(--line);padding:12px 0}
  .page-btn:last-child{border-bottom:0}
  .page-btn.next{border-left:0;padding-left:0}
}
@media (min-width:941px) and (max-height:720px){
  .hero{margin-bottom:14px}
  .title{font-size:clamp(2.1rem,1.1rem + 2.3vw,2.9rem)}
  .summary{margin-top:8px;line-height:1.5}
  .stage{aspect-ratio:1.85 / 1}
}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{transition-duration:.01ms !important;animation-duration:.01ms !important;scroll-behavior:auto !important}
}
`;

  const TEMPLATE = `
<article class="lesson">
  <header class="hero">
    <p class="crumb">
      <span class="crumb-mark" aria-hidden="true"></span>
      <span class="crumb-group"></span>
      <span class="crumb-sep" aria-hidden="true">/</span>
      <span class="crumb-lesson">Lesson <b data-lesson-no></b> <span data-lesson-of></span></span>
      <span class="crumb-meta"></span>
    </p>
    <h1 class="title"></h1>
    <p class="summary"></p>
  </header>
  <div class="layout">
    <section class="watch" aria-label="Lesson animation">
      <div class="screen">
        <div class="stage" role="img" aria-label="Lesson illustration"></div>
        <div class="bar" role="group" aria-label="Playback controls">
          <button class="ctl play" type="button" data-play data-icon="play" aria-label="Play lesson" title="Play lesson (Space)"></button>
          <button class="ctl" type="button" data-replay aria-label="Replay lesson" title="Replay lesson (R)"></button>
          <div class="seek-wrap">
            <span class="seek-ticks" aria-hidden="true"></span>
            <input class="seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Lesson timeline">
          </div>
          <span class="time"><b data-time-cur>0:00</b><span data-time-total></span></span>
          <button class="speed" type="button" data-speed aria-label="Playback speed: 1 times" title="Playback speed">1×</button>
          <button class="ctl" type="button" data-fs aria-label="Enter fullscreen" title="Fullscreen (F)"></button>
        </div>
        <button class="fs-exit" type="button" data-fs-exit hidden></button>
      </div>
    </section>
    <aside class="side" aria-label="Lesson steps and navigation">
      <div class="side-head">
        <h2>Lesson steps</h2>
        <span class="counter" aria-hidden="true"><b data-count-cur>1</b> / <span data-count-total>4</span></span>
      </div>
      <ol class="steps"></ol>
      <nav class="pager" aria-label="Lesson navigation">
        <button class="page-btn prev" type="button" data-prev>
          <span class="page-arrow" aria-hidden="true"></span>
          <span class="page-text"><span class="page-label">Previous lesson</span><span class="page-title"></span></span>
        </button>
        <button class="page-btn next" type="button" data-next>
          <span class="page-text"><span class="page-label">Next lesson</span><span class="page-title"></span></span>
          <span class="page-arrow" aria-hidden="true"></span>
        </button>
      </nav>
    </aside>
  </div>
  <div class="fallback" hidden>
    <h1 class="fallback-title"></h1>
    <p class="fallback-text"></p>
    <button class="fallback-btn" type="button" data-retry>Try again</button>
  </div>
</article>`;

  class RayuLesson extends HTMLElement {
    static get observedAttributes() { return ['lesson']; }

    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = '<style>' + CSS + '</style>' + TEMPLATE;
      const $ = (sel) => this.shadowRoot.querySelector(sel);

      this._article = $('.lesson');
      this._groupEl = $('.crumb-group');
      this._sepEl = $('.crumb-sep');
      this._markEl = $('.crumb-mark');
      this._noEl = $('[data-lesson-no]');
      this._ofEl = $('[data-lesson-of]');
      this._metaEl = $('.crumb-meta');
      this._titleEl = $('.title');
      this._summaryEl = $('.summary');
      this._screenEl = $('.screen');
      this._stageEl = $('.stage');
      this._playBtn = $('[data-play]');
      this._replayBtn = $('[data-replay]');
      this._seekEl = $('.seek');
      this._ticksEl = $('.seek-ticks');
      this._timeCurEl = $('[data-time-cur]');
      this._timeTotalEl = $('[data-time-total]');
      this._speedBtn = $('[data-speed]');
      this._fsBtn = $('[data-fs]');
      this._fsExitBtn = $('[data-fs-exit]');
      this._fsExitBtn.innerHTML = ICONS.shrink + '<span>Exit</span>';
      this._stepsEl = $('.steps');
      this._countCurEl = $('[data-count-cur]');
      this._countTotalEl = $('[data-count-total]');
      this._prevBtn = $('[data-prev]');
      this._nextBtn = $('[data-next]');
      this._prevTitleEl = this._prevBtn.querySelector('.page-title');
      this._nextTitleEl = this._nextBtn.querySelector('.page-title');
      this._prevBtn.querySelector('.page-arrow').innerHTML = ICONS.arrowLeft;
      this._nextBtn.querySelector('.page-arrow').innerHTML = ICONS.arrowRight;
      this._fallbackEl = $('.fallback');
      this._fallbackTitleEl = $('.fallback-title');
      this._fallbackTextEl = $('.fallback-text');
      this._retryBtn = $('[data-retry]');

      this._lessons = [];
      this._lesson = null;
      this._idx = -1;
      this._n = 4;
      this._step = 0;
      this._progress = 0;
      this._playing = false;
      this._speed = 1;
      this._reduced = !!(window.matchMedia && window.matchMedia(RM_QUERY).matches);
      this._draw = null;
      this._drawFailed = false;
      this._noteShown = false;
      this._raf = 0;
      this._lastTs = null;
      this._rmHold = 0;
      this._lastIndex = -1;
      this._lastSec = -1;
      this._lastPlayKey = '';
      this._stepBtns = [];
      this._stepItems = [];
      this._segFills = [];
      this._capEls = [];
      this._attached = false;
      this._mq = null;
      this._pseudoFs = false;
      this._tick = this._tick.bind(this);

      this._replayBtn.innerHTML = ICONS.replay;
      this._speedBtn.textContent = this._speed + '×';
      if (this._canFullscreen()) {
        this._fsBtn.hidden = false;
        this._fsBtn.innerHTML = ICONS.expand;
      } else {
        this._fsBtn.hidden = true;
      }

      this._playBtn.addEventListener('click', () => this._togglePlay());
      this._replayBtn.addEventListener('click', () => this._replay());
      this._speedBtn.addEventListener('click', () => this._cycleSpeed());
      this._fsBtn.addEventListener('click', () => this._toggleFullscreen());
      this._fsExitBtn.addEventListener('click', () => this._exitPseudo());
      this._prevBtn.addEventListener('click', () => this._goRelative(-1));
      this._nextBtn.addEventListener('click', () => this._goRelative(1));
      this._retryBtn.addEventListener('click', () => this._renderLesson());
      this._seekEl.addEventListener('input', () => this._onSeekInput());
      this._seekEl.addEventListener('keydown', (e) => this._onSeekKeyDown(e));
    }

    /* ---------- Lifecycle ---------- */

    connectedCallback() {
      this._attach();
      const attr = this.getAttribute('lesson') || '';
      if (!this._lesson || this._lesson.slug !== attr) {
        this._renderLesson();
      } else {
        this._renderFrame(true);
        if (this._playing) {
          this._lastTs = null;
          this._schedule();
        }
      }
    }

    disconnectedCallback() {
      this._exitPseudo();
      this._cancelLoop();
      this._detach();
    }

    attributeChangedCallback(name, oldValue, newValue) {
      if (name === 'lesson' && oldValue !== newValue && this._attached) this._renderLesson();
    }

    _attach() {
      if (this._attached) return;
      this._attached = true;
      if (window.matchMedia) {
        this._mq = window.matchMedia(RM_QUERY);
        this._reduced = this._mq.matches;
        this._onMq = (e) => this._setReduced(e.matches);
        if (this._mq.addEventListener) this._mq.addEventListener('change', this._onMq);
        else if (this._mq.addListener) this._mq.addListener(this._onMq);
      }
      this._onDocKey = (e) => this._handleDocKey(e);
      this._onFsChange = () => this._syncFullscreenButton();
      this._onWinLoad = () => {
        if (!this._lesson) this._renderLesson();
        else if (!this._draw) {
          this._initStage();
          this._renderFrame(true);
        }
      };
      document.addEventListener('keydown', this._onDocKey);
      document.addEventListener('fullscreenchange', this._onFsChange);
      document.addEventListener('webkitfullscreenchange', this._onFsChange);
      window.addEventListener('load', this._onWinLoad);
    }

    _detach() {
      if (!this._attached) return;
      this._attached = false;
      if (this._mq && this._onMq) {
        if (this._mq.removeEventListener) this._mq.removeEventListener('change', this._onMq);
        else if (this._mq.removeListener) this._mq.removeListener(this._onMq);
      }
      if (this._onDocKey) document.removeEventListener('keydown', this._onDocKey);
      if (this._onFsChange) {
        document.removeEventListener('fullscreenchange', this._onFsChange);
        document.removeEventListener('webkitfullscreenchange', this._onFsChange);
      }
      if (this._onWinLoad) window.removeEventListener('load', this._onWinLoad);
      this._mq = null;
      this._onMq = null;
    }

    /* ---------- Rendering a lesson ---------- */

    _renderLesson() {
      this._cancelLoop();
      this._playing = false;
      this._rmHold = 0;
      this._lastTs = null;

      const lessons = Array.isArray(window.RayuLessons) ? window.RayuLessons : [];
      this._lessons = lessons;
      const slug = this.getAttribute('lesson') || '';
      const idx = lessons.findIndex((l) => l && l.slug === slug);

      if (!lessons.length) {
        this._lesson = null;
        this._idx = -1;
        this._showFallback(
          'Lessons aren’t loaded yet',
          'The lesson data has not loaded yet. Reload the page to try again.',
          true
        );
        return;
      }
      if (idx < 0) {
        this._lesson = null;
        this._idx = -1;
        this._showFallback(
          'That lesson wasn’t found',
          'No lesson uses the name “' + (slug || 'blank') + '”.',
          false
        );
        return;
      }
      const lesson = lessons[idx];
      if (!lesson || !Array.isArray(lesson.steps) || !lesson.steps.length) {
        this._lesson = null;
        this._idx = -1;
        this._showFallback('This lesson has no steps yet', 'The lesson animation cannot be drawn without steps.', false);
        return;
      }

      this._lesson = lesson;
      this._idx = idx;
      this._n = Math.min(4, Math.max(1, lesson.steps.length));
      this._article.classList.remove('is-empty');
      this._fallbackEl.hidden = true;

      const hasGroup = !!(lesson.group && lesson.group.trim());
      this._groupEl.hidden = !hasGroup;
      this._sepEl.hidden = !hasGroup;
      this._markEl.hidden = false;
      this._groupEl.textContent = lesson.group || '';
      this._noEl.textContent = pad2(idx + 1);
      this._ofEl.textContent = 'of ' + lessons.length;
      this._metaEl.textContent = plural(this._n, 'step', 'steps') + ', ' + (this._n * STEP_SECONDS) + ' sec';
      this._titleEl.textContent = lesson.heading || lesson.title || '';
      this._summaryEl.textContent = lesson.summary || '';
      this._summaryEl.hidden = !lesson.summary;

      // Timeline ticks at step boundaries
      this._ticksEl.innerHTML = '';
      for (let i = 1; i < this._n; i++) {
        const tick = document.createElement('span');
        tick.style.left = ((i / this._n) * 100).toFixed(4) + '%';
        this._ticksEl.appendChild(tick);
      }
      this._timeTotalEl.textContent = ' / ' + fmtClock(this._n * STEP_SECONDS);
      this._countTotalEl.textContent = String(this._n);

      // Steps
      this._stepsEl.innerHTML = '';
      this._stepBtns = [];
      this._stepItems = [];
      this._segFills = [];
      this._capEls = [];
      for (let i = 0; i < this._n; i++) {
        const st = lesson.steps[i] || { title: '', caption: '' };
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'step';
        btn.setAttribute('aria-label', 'Step ' + (i + 1) + ' of ' + this._n + ': ' + (st.title || ''));
        btn.setAttribute('aria-describedby', 'rayu-cap-' + i);

        const disc = document.createElement('span');
        disc.className = 'disc';
        disc.setAttribute('aria-hidden', 'true');
        disc.textContent = String(i + 1);

        const text = document.createElement('span');
        text.className = 'step-text';
        const title = document.createElement('span');
        title.className = 'step-title';
        title.textContent = st.title || '';
        const cap = document.createElement('span');
        cap.className = 'cap';
        cap.id = 'rayu-cap-' + i;
        cap.setAttribute('aria-hidden', 'true');
        const capInner = document.createElement('span');
        capInner.className = 'cap-inner';
        const capText = document.createElement('span');
        capText.className = 'cap-text';
        capText.textContent = st.caption || '';
        capInner.appendChild(capText);
        cap.appendChild(capInner);
        text.appendChild(title);
        text.appendChild(cap);

        btn.appendChild(disc);
        btn.appendChild(text);
        btn.addEventListener('click', () => this._gotoStep(i));
        li.appendChild(btn);

        if (i < this._n - 1) {
          const seg = document.createElement('span');
          seg.className = 'seg';
          seg.setAttribute('aria-hidden', 'true');
          const fill = document.createElement('span');
          fill.className = 'seg-fill';
          seg.appendChild(fill);
          li.appendChild(seg);
          this._segFills.push(fill);
        }

        this._stepsEl.appendChild(li);
        this._stepBtns.push(btn);
        this._stepItems.push(li);
        this._capEls.push(cap);
      }

      // Prev / next lesson controls
      const prev = lessons[idx - 1];
      const next = lessons[idx + 1];
      this._prevBtn.disabled = !prev;
      this._nextBtn.disabled = !next;
      if (prev) {
        this._prevTitleEl.textContent = prev.title || prev.heading || prev.slug;
        this._prevBtn.setAttribute('aria-label', 'Previous lesson: ' + (prev.title || prev.heading || prev.slug));
      } else {
        this._prevTitleEl.textContent = 'Start of the guide';
        this._prevBtn.setAttribute('aria-label', 'No previous lesson');
      }
      if (next) {
        this._nextTitleEl.textContent = next.title || next.heading || next.slug;
        this._nextBtn.setAttribute('aria-label', 'Next lesson: ' + (next.title || next.heading || next.slug));
      } else {
        this._nextTitleEl.textContent = 'End of the guide';
        this._nextBtn.setAttribute('aria-label', 'No next lesson');
      }

      // Player initial state for this lesson
      this._step = 0;
      this._progress = this._reduced ? 1 : 0;
      this._lastIndex = -1;
      this._lastSec = -1;
      this._lastPlayKey = '';
      this._rmHold = 0;
      this._lastTs = null;
      this._speedBtn.textContent = this._speed + '×';
      this._speedBtn.setAttribute('aria-label', 'Playback speed: ' + this._speed + ' times');

      this._stageEl.dataset.lesson = lesson.slug;
      this._stageEl.dataset.step = '0';
      this._initStage();
      this._syncPlayButton();
      this._renderFrame(true);
      this.dataset.ready = 'true';

      this.dispatchEvent(new CustomEvent('rayu-lesson-change', {
        detail: { slug: lesson.slug, index: idx, total: lessons.length, lesson },
        bubbles: true,
        composed: true
      }));

      if (!this._reduced) this._play();
    }

    _showFallback(title, text, canRetry) {
      this._article.classList.add('is-empty');
      this._fallbackEl.hidden = false;
      this._fallbackTitleEl.textContent = title;
      this._fallbackTextEl.textContent = text;
      this._retryBtn.hidden = !canRetry;
      this._syncPlayButton();
      this._cancelLoop();
      this.dataset.ready = 'error';
      this.dataset.playing = 'false';
    }

    /* ---------- Stage bridge ---------- */

    _initStage() {
      if (this._draw) return true;
      const host = this._stageEl;
      if (typeof window.createRayuStage === 'function') {
        try {
          host.replaceChildren();
          const draw = window.createRayuStage(host);
          if (typeof draw === 'function') {
            this._draw = draw;
            this._drawFailed = false;
            this._noteShown = false;
            return true;
          }
          console.error('[rayu-lesson] createRayuStage(container) must return a draw function.');
        } catch (err) {
          console.error('[rayu-lesson] createRayuStage(container) threw:', err);
        }
      }
      if (!this._noteShown) {
        this._noteShown = true;
        host.replaceChildren();
        const note = document.createElement('p');
        note.className = 'stage-note';
        note.textContent = 'The illustration could not load.';
        host.appendChild(note);
      }
      return false;
    }

    _callDraw(index, progress) {
      if (!this._draw || !this._lesson) return;
      const step = this._lesson.steps[index] || this._lesson.steps[0];
      this._stageEl.dataset.lesson = this._lesson.slug;
      this._stageEl.dataset.step = String(index);
      try {
        this._draw(step, clamp01(progress), index, this._reduced);
      } catch (err) {
        if (!this._drawFailed) {
          this._drawFailed = true;
          console.error('[rayu-lesson] stage draw function threw:', err);
        }
      }
    }

    /* ---------- Frame rendering ---------- */

    _renderFrame(force) {
      if (!this._lesson) return;
      const n = this._n;
      const step = Math.min(n - 1, Math.max(0, this._step));
      const progress = clamp01(this._progress);

      if (force || step !== this._lastIndex) {
        this._lastIndex = step;
        this._applyStepUI(step);
      }

      const frac = (step + progress) / n;
      const seekVal = Math.round(frac * 1000);
      if (Number(this._seekEl.value) !== seekVal) this._seekEl.value = String(seekVal);
      this._seekEl.style.setProperty('--fill', (frac * 100).toFixed(2) + '%');

      for (let i = 0; i < this._segFills.length; i++) {
        const f = i < step ? 1 : i === step ? progress : 0;
        this._segFills[i].style.height = (f * 100).toFixed(1) + '%';
      }

      const total = n * STEP_SECONDS;
      const sec = Math.min(total, Math.floor((step + progress) * STEP_SECONDS + 1e-4));
      if (sec !== this._lastSec) {
        this._lastSec = sec;
        this._timeCurEl.textContent = fmtClock(sec);
      }

      const stepData = this._lesson.steps[step] || {};
      const valueText = 'Step ' + (step + 1) + ' of ' + n + ': ' + (stepData.title || '') + '. ' +
        fmtClock(sec) + ' of ' + fmtClock(total);
      if ((!this._playing || force) && this._seekEl.getAttribute('aria-valuetext') !== valueText) {
        this._seekEl.setAttribute('aria-valuetext', valueText);
      }

      this._callDraw(step, progress);
    }

    _applyStepUI(step) {
      for (let i = 0; i < this._stepItems.length; i++) {
        const active = i === step;
        this._stepItems[i].classList.toggle('is-active', active);
        this._stepItems[i].classList.toggle('is-done', i < step);
        if (active) this._stepBtns[i].setAttribute('aria-current', 'step');
        else this._stepBtns[i].removeAttribute('aria-current');
        if (this._capEls[i]) {
          if (active) this._capEls[i].removeAttribute('aria-hidden');
          else this._capEls[i].setAttribute('aria-hidden', 'true');
        }
      }
      this._countCurEl.textContent = String(step + 1);
      const stepData = (this._lesson && this._lesson.steps[step]) || {};
      this._stageEl.setAttribute('aria-label', 'Illustration for step ' + (step + 1) + ' of ' + this._n + ': ' + (stepData.title || ''));
      this.dataset.step = String(step + 1);
    }

    _syncPlayButton() {
      const ended = this._step === this._n - 1 && this._progress >= 1;
      let icon = 'play';
      let label = 'Play lesson';
      let hint = 'Play lesson (Space)';
      if (this._playing) {
        icon = 'pause';
        label = 'Pause lesson';
        hint = 'Pause lesson (Space)';
      } else if (ended) {
        icon = 'replay';
        label = 'Replay lesson';
        hint = 'Replay lesson (Space)';
      }
      const key = icon + '|' + label;
      if (key !== this._lastPlayKey) {
        this._lastPlayKey = key;
        this._playBtn.innerHTML = ICONS[icon];
        this._playBtn.dataset.icon = icon;
        this._playBtn.setAttribute('aria-label', label);
        this._playBtn.title = hint;
        this._screenEl.classList.toggle('is-playing', this._playing);
        this.dataset.playing = this._playing ? 'true' : 'false';
      }
    }

    /* ---------- Transport ---------- */

    _play() {
      if (!this._lesson) return;
      const n = this._n;
      if (this._reduced) {
        if (this._step === n - 1 && this._progress >= 1) {
          this._step = 0;
          this._progress = 1;
        }
      } else if (this._step === n - 1 && this._progress >= 1) {
        this._step = 0;
        this._progress = 0;
      } else if (this._progress >= 1) {
        this._step = Math.min(n - 1, this._step + 1);
        this._progress = 0;
      }
      this._playing = true;
      this._rmHold = 0;
      this._lastTs = null;
      this._syncPlayButton();
      this._renderFrame(true);
      this._schedule();
    }

    _pause() {
      if (!this._playing) return;
      this._playing = false;
      this._cancelLoop();
      this._rmHold = 0;
      this._syncPlayButton();
      this._renderFrame();
    }

    _togglePlay() {
      if (this._playing) this._pause();
      else this._play();
    }

    _replay() {
      if (!this._lesson) return;
      this._cancelLoop();
      this._playing = false;
      this._step = 0;
      this._progress = this._reduced ? 1 : 0;
      this._rmHold = 0;
      this._lastTs = null;
      if (this._reduced) {
        this._syncPlayButton();
        this._renderFrame();
      } else {
        this._play();
      }
    }

    _gotoStep(i) {
      if (!this._lesson) return;
      this._cancelLoop();
      this._playing = false;
      this._step = Math.min(this._n - 1, Math.max(0, i));
      this._progress = 1;
      this._rmHold = 0;
      this._lastTs = null;
      this._syncPlayButton();
      this._renderFrame();
    }

    _keyboardStep(dir) {
      if (!this._lesson) return;
      const target = this._step + dir;
      if (target < 0 || target > this._n - 1) return;
      this._gotoStep(target);
    }

    _cycleSpeed() {
      const i = SPEEDS.indexOf(this._speed);
      this._speed = SPEEDS[(i + 1) % SPEEDS.length];
      this._speedBtn.textContent = this._speed + '×';
      this._speedBtn.setAttribute('aria-label', 'Playback speed: ' + this._speed + ' times');
    }

    _onSeekInput() {
      this._seekToFraction(Number(this._seekEl.value) / 1000);
    }

    _onSeekKeyDown(e) {
      if (!this._lesson) return;
      const k = e.key;
      if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'Home' && k !== 'End' && k !== 'PageUp' && k !== 'PageDown') return;
      e.preventDefault();
      e.stopPropagation();
      if (k === 'PageUp') { this._gotoStep(Math.max(0, this._step - 1)); return; }
      if (k === 'PageDown') { this._gotoStep(Math.min(this._n - 1, this._step + 1)); return; }
      const total = this._n * STEP_SECONDS;
      let t = ((this._step + this._progress) / this._n) * total;
      if (k === 'ArrowLeft') t -= 1;
      else if (k === 'ArrowRight') t += 1;
      else if (k === 'Home') t = 0;
      else if (k === 'End') t = total;
      this._seekToFraction(Math.min(total, Math.max(0, t)) / total);
    }

    _seekToFraction(f) {
      if (!this._lesson) return;
      f = clamp01(f);
      const n = this._n;
      this._cancelLoop();
      this._playing = false;
      this._rmHold = 0;
      this._lastTs = null;
      if (this._reduced) {
        this._step = Math.min(n - 1, Math.floor(f * n));
        this._progress = 1;
      } else if (f >= 1) {
        this._step = n - 1;
        this._progress = 1;
      } else {
        const p = f * n;
        this._step = Math.min(n - 1, Math.floor(p));
        this._progress = clamp01(p - this._step);
      }
      this._syncPlayButton();
      this._renderFrame();
    }

    _goRelative(dir) {
      const target = this._lessons[this._idx + dir];
      if (!target) return;
      const slug = target.slug;
      if (this.getAttribute('lesson') === slug) this._renderLesson();
      else this.setAttribute('lesson', slug);
    }

    /* ---------- Animation loop ---------- */

    _schedule() {
      if (this._playing && !this._raf) {
        this._lastTs = null;
        this._raf = requestAnimationFrame(this._tick);
      }
    }

    _cancelLoop() {
      if (this._raf) {
        cancelAnimationFrame(this._raf);
        this._raf = 0;
      }
      this._lastTs = null;
    }

    _tick(ts) {
      this._raf = 0;
      if (!this._playing || !this._lesson) return;
      if (this._lastTs == null) this._lastTs = ts;
      let dt = (ts - this._lastTs) / 1000;
      this._lastTs = ts;
      if (!(dt > 0)) dt = 0;
      if (dt > 0.15) dt = 0.15;

      let ended = false;
      let dirty = false;

      if (this._reduced) {
        this._rmHold += dt * this._speed;
        if (this._rmHold >= RM_DWELL) {
          this._rmHold = 0;
          if (this._step < this._n - 1) {
            this._step += 1;
            this._progress = 1;
            dirty = true;
          } else {
            ended = true;
          }
        }
      } else {
        this._progress += (dt * this._speed) / STEP_SECONDS;
        dirty = true;
        if (this._progress >= 1) {
          if (this._step < this._n - 1) {
            this._step += 1;
            this._progress = 0;
          } else {
            this._progress = 1;
            ended = true;
          }
        }
      }

      if (ended) {
        this._playing = false;
        this._renderFrame();
        this._syncPlayButton();
        return;
      }
      if (dirty) this._renderFrame();
      this._raf = requestAnimationFrame(this._tick);
    }

    /* ---------- Reduced motion ---------- */

    _setReduced(rm) {
      if (this._reduced === rm) return;
      this._reduced = rm;
      this._cancelLoop();
      this._playing = false;
      this._rmHold = 0;
      if (this._lesson) {
        if (rm) this._progress = 1;
        this._syncPlayButton();
        this._renderFrame();
      }
    }

    /* ---------- Fullscreen ---------- */

    _canFullscreen() {
      const el = this._screenEl;
      return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen));
    }

    _fullscreenElement() {
      return document.fullscreenElement || document.webkitFullscreenElement || null;
    }

    _isScreenFullscreen() {
      const root = this.shadowRoot;
      if (root && root.fullscreenElement) return root.fullscreenElement === this._screenEl;
      const fs = this._fullscreenElement();
      return fs === this._screenEl || fs === this;
    }

    _enterPseudo() {
      if (this._pseudoFs || !this._screenEl.isConnected) return;
      this._pseudoFs = true;
      this._screenEl.classList.add('is-pseudo-fs');
      this._fsExitBtn.hidden = false;
      document.documentElement.classList.add('rayu-lesson-fs-lock');
      this._syncFullscreenButton();
    }

    _exitPseudo() {
      if (!this._pseudoFs) return;
      this._pseudoFs = false;
      this._screenEl.classList.remove('is-pseudo-fs');
      this._fsExitBtn.hidden = true;
      document.documentElement.classList.remove('rayu-lesson-fs-lock');
      this._syncFullscreenButton();
    }

    _toggleFullscreen() {
      const el = this._screenEl;
      this._fsToken = (this._fsToken || 0) + 1;
      const token = this._fsToken;
      if (this._pseudoFs) {
        this._exitPseudo();
        return;
      }
      if (this._fullscreenElement()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) {
          try {
            const p = exit.call(document);
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch (_) {}
        }
        return;
      }
      const request = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!request) {
        this._enterPseudo();
        return;
      }
      try {
        const p = request.call(el);
        if (p && typeof p.then === 'function') {
          p.then(
            () => { this._syncFullscreenButton(); },
            () => { if (this._fsToken === token) this._enterPseudo(); }
          );
        } else {
          window.setTimeout(() => {
            if (this._fsToken === token && this._screenEl.isConnected && !this._isScreenFullscreen()) this._enterPseudo();
          }, 300);
        }
      } catch (err) {
        this._enterPseudo();
      }
    }

    _syncFullscreenButton() {
      const on = this._isScreenFullscreen() || this._pseudoFs;
      if (this._fsBtn.hidden) return;
      this._fsBtn.innerHTML = on ? ICONS.shrink : ICONS.expand;
      this._fsBtn.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Enter fullscreen');
      this._fsBtn.title = on ? 'Exit fullscreen (F)' : 'Fullscreen (F)';
      this._screenEl.classList.toggle('is-fs', on);
    }

    /* ---------- Keyboard ---------- */

    _handleDocKey(e) {
      if (!this._lesson || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
      const origin = path[0] || e.target;
      const k = e.key;

      if (origin && origin.closest && origin.closest('dialog')) return;
      if (this._pseudoFs && (k === 'Escape' || k === 'Esc')) {
        e.preventDefault();
        this._exitPseudo();
        return;
      }

      const inside = path.indexOf(this.shadowRoot) !== -1;
      const fullscreen = this._pseudoFs || this._isScreenFullscreen();
      if (!inside && !fullscreen) return;

      const tag = origin && origin.tagName;
      const isTextEntry = (tag === 'INPUT' && origin.type !== 'range') || tag === 'TEXTAREA' || tag === 'SELECT' ||
        !!(origin && origin.isContentEditable);
      if (isTextEntry) return;

      const isButtonLike = !!(origin && origin.closest && origin.closest('button, a, summary, [role="button"]'));
      const isSeek = origin === this._seekEl;

      if (k === ' ' || k === 'Spacebar') {
        if (isButtonLike) return;
        if (e.repeat) return;
        e.preventDefault();
        this._togglePlay();
      } else if (k === 'k' || k === 'K') {
        if (e.repeat) return;
        e.preventDefault();
        this._togglePlay();
      } else if (k === 'r' || k === 'R') {
        e.preventDefault();
        this._replay();
      } else if (k === 'f' || k === 'F') {
        if (!this._fsBtn.hidden) {
          e.preventDefault();
          this._toggleFullscreen();
        }
      } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
        if (isSeek) return;
        e.preventDefault();
        this._keyboardStep(k === 'ArrowRight' ? 1 : -1);
      }
    }
  }

  customElements.define('rayu-lesson', RayuLesson);
})();
