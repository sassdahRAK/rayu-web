/*!
 * RayuCode lesson stage — original animated editorial illustration.
 * Classic script (no modules, no network, no dependencies, file:// friendly).
 *
 *   var render = window.createRayuStage(container);
 *   render(step, progress, index, reducedMotion);
 *
 *   step  : { title, caption, kind, label, input, output }
 *           kind is one of 'terminal' | 'prompt' | 'keys' | 'flow' | 'settings'
 *   progress : 0..1 inside the current step
 *   index    : 0..3 step index (drives small visual variations)
 *   reducedMotion : boolean — when true the finished frame is shown
 *
 * Every frame is a pure function of the arguments (no transitions, no timers,
 * no wall-clock): arbitrary seeks are exact and progress = 1 holds the result.
 */
(function (global) {
  'use strict';

  var doc = global.document;
  if (!doc) return;

  var uidSeq = 0;
  var KINDS = { terminal: 1, prompt: 1, keys: 1, flow: 1, settings: 1 };
  var FALLBACK_STEP = { title: '', caption: '', kind: 'terminal', label: 'Terminal', input: 'cd ~/projects/my-app', output: 'rayu' };
  var RAIL_N = 14;

  /* ------------------------------------------------------------------ *
   *  Small deterministic math helpers
   * ------------------------------------------------------------------ */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(p, a, b) { return clamp01((p - a) / (b - a)); }
  function easeInOutQuad(t) { t = clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOutCubic(t) { t = 1 - clamp01(t); return 1 - t * t * t; }
  function easeInOutCubic(t) { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutBack(t) { t = clamp01(t); var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function bell(p, center, half) { var d = Math.abs(p - center) / half; return d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d); }
  function smoothstep(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function toNum(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clean(v, max) {
    var s = v == null ? '' : String(v);
    s = s.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (s.length > max) s = s.slice(0, max - 1).replace(/\s+$/, '') + '\u2026';
    return s;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Derive 1..4 keycaps for the "keys" kind from the step input. */
  function parseKeys(raw) {
    var s = String(raw || '').trim();
    var out = [];
    var chord = s.match(/^([^\s+]{1,10}(?:\s*\+\s*[^\s+]{1,10}){1,3})$/);
    if (chord) {
      out = chord[1].split(/\s*\+\s*/);
    } else {
      var combo = s.match(/(?:Shift|Ctrl|Cmd|Alt|Option|Fn)\s*\+\s*[A-Za-z0-9]+/);
      if (combo) {
        out = combo[0].split(/\s*\+\s*/);
      } else {
        var known = s.match(/\b(Enter|Return|Tab|Esc|Escape|Space|Backspace|Up|Down|Left|Right)\b/i);
        if (known) {
          out = [known[1]];
        } else {
          var first = s.split(/\s+/)[0] || '';
          first = first.replace(/^[`"'([{]+|[`"'),.;:!?\]]+$/g, '');
          if (first && first.length <= 9) out = [first];
          out.push('Enter');
        }
      }
    }
    out = out.slice(0, 4).map(function (k) {
      k = String(k).replace(/^Return$/i, 'Enter').replace(/^Escape$/i, 'Esc');
      return k.length > 9 ? k.slice(0, 8) + '\u2026' : k;
    });
    if (!out.length) out = ['Enter'];
    return out;
  }

  /* `cd <dir>` followed by a bare command means "now run this next":
     the second line is rendered as a fresh prompt, not as a check-marked result. */
  function isFollowUpCommand(input, output) {
    var i = String(input || '').trim();
    var o = String(output || '').trim();
    if (!/^cd(\s|$)/.test(i)) return false;
    if (!o || o.length > 24) return false;
    return /^[a-z][a-zA-Z0-9_./~-]*(\s+[-\w./~=:@]+){0,3}$/.test(o);
  }

  /* ------------------------------------------------------------------ *
   *  SVG art: kind badge icons, node icons, check, and the Rayu fox
   * ------------------------------------------------------------------ */
  var SVG_OPEN = function (extra) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"' + (extra || '') + '>'; };

  var ICON = {
    terminal: SVG_OPEN() + '<path d="M5 7.5 L10.5 12.5 L5 17.5"/><path d="M12.5 17.5 H19"/></svg>',
    prompt: SVG_OPEN() + '<path d="M4.6 5.5 H19.4 A1.6 1.6 0 0 1 21 7.1 V15 A1.6 1.6 0 0 1 19.4 16.6 H12.2 L7.2 20.6 V16.6 H4.6 A1.6 1.6 0 0 1 3 15 V7.1 A1.6 1.6 0 0 1 4.6 5.5 Z"/><path d="M7.6 10.4 H16.4 M7.6 13.4 H13"/></svg>',
    keys: SVG_OPEN() + '<rect x="3" y="6" width="18" height="12" rx="3.4"/><path d="M8 12 H16"/></svg>',
    flow: SVG_OPEN() + '<circle cx="5.6" cy="12" r="2.7"/><circle cx="18.4" cy="12" r="2.7"/><path d="M8.7 12 H15.3"/></svg>',
    settings: SVG_OPEN() + '<path d="M3.5 8 H20.5 M3.5 16 H20.5"/><circle cx="9" cy="8" r="2.7" fill="currentColor" stroke="none"/><circle cx="15.5" cy="16" r="2.7" fill="currentColor" stroke="none"/></svg>'
  };

  var NODE_ICONS = [
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7.5 L10 12 L5 16.5 M12.5 16.5 H18.5"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.5 H13.5 L18 8 V20.5 H7 Z M13.5 3.5 V8 H18 M10 12.5 H15 M10 16 H15"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 C12.8 7.6 14.4 9.6 19.2 12 C14.4 14.4 12.8 16.4 12 20.8 C11.2 16.4 9.6 14.4 4.8 12 C9.6 9.6 11.2 7.6 12 3.2 Z"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 21 V4 M6.5 5.5 H18 L15.6 9.5 L18 13.5 H6.5"/></svg>'
  ];

  var ICO_CHECK = '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.8 11.6 L9.1 15.9 L17.2 6.4"/></svg>';
  var ICO_TICK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.6 8.6 L6.6 11.6 L12.4 4.9"/></svg>';
  var ICO_LAPTOP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="11" rx="2.2"/><path d="M2 19.5 H22"/></svg>';
  var ICO_TERM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.8"/><path d="M7.2 9 L10.4 12 L7.2 15 M12.6 15 H16.6"/></svg>';
  var ICO_AVATAR = '<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M6 0.7 C6.7 3.8 8.2 5.3 11.3 6 C8.2 6.7 6.7 8.2 6 11.3 C5.3 8.2 3.8 6.7 0.7 6 C3.8 5.3 5.3 3.8 6 0.7 Z"/></svg>';
  var ICO_SET1 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.2" y="7" width="19.6" height="10" rx="5"/><circle cx="16.2" cy="12" r="2.7" fill="currentColor" stroke="none"/></svg>';
  var ICO_SET2 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 12 H21"/><circle cx="9" cy="12" r="3.3" fill="#1B2038" stroke="currentColor" stroke-width="2.2"/></svg>';
  var ICO_SET3 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="5.4" height="10" rx="2"/><rect x="9.4" y="7" width="5.4" height="10" rx="2"/><rect x="15.8" y="7" width="5.2" height="10" rx="2"/></svg>';

  /* The fox scene. `__P__` is replaced with a per-instance id prefix. */
  var FOX_SVG = [
    '<svg class="rs-fox" viewBox="-14 0 322 330" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">',
    '<defs>',
    '<clipPath id="__P__tailClip"><path d="M116 292 C96 314 56 322 30 306 C2 290 -10 256 -2 224 C6 192 24 164 44 144 C46 138 52 134 58 132 C56 152 54 170 60 186 C72 170 88 160 106 158 C98 176 94 192 96 208 C104 200 114 196 124 194 L116 292 Z"/></clipPath>',
    '<clipPath id="__P__headClip"><path d="M168 42 C196 42 218 54 230 74 C238 86 244 98 250 108 C258 114 262 118 264 124 C254 128 246 130 240 130 C248 136 254 142 258 150 C246 150 236 150 228 148 C232 156 234 162 234 168 C222 176 206 182 190 185 C182 187 166 187 156 185 C138 182 122 176 110 168 C102 164 96 162 92 158 C102 154 110 152 116 150 C106 146 96 142 84 138 C98 136 108 134 116 132 C104 128 94 122 84 116 C96 110 104 104 112 98 C116 86 124 72 136 60 C144 48 156 42 168 42 Z"/></clipPath>',
    '<clipPath id="__P__eyeClip"><path d="M0 -15 C8.5 -15 13.5 -7 13.5 1.5 C13.5 10.5 7.5 16 0 16 C-8.5 16 -13.5 9 -13.5 0 C-13.5 -9 -8.5 -15 0 -15 Z"/></clipPath>',
    '<radialGradient id="__P__glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFD27A" stop-opacity=".78"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>',
    '</defs>',

    /* ground shadows (stay put while the fox hops) */
    '<g id="__P__shadows">',
    '<ellipse cx="150" cy="317" rx="134" ry="12" fill="#8C4015" opacity=".16"/>',
    '<ellipse cx="257" cy="316" rx="48" ry="6.5" fill="#8C4015" opacity=".2"/>',
    '</g>',

    /* TAIL */
    '<g id="__P__tail">',
    '<path d="M116 292 C96 314 56 322 30 306 C2 290 -10 256 -2 224 C6 192 24 164 44 144 C46 138 52 134 58 132 C56 152 54 170 60 186 C72 170 88 160 106 158 C98 176 94 192 96 208 C104 200 114 196 124 194 L116 292 Z" fill="#F26E1E" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<g clip-path="url(#__P__tailClip)">',
    '<path d="M-12 110 L132 110 L132 148 L112 160 L92 172 L70 194 L64 186 L48 204 L42 196 L26 212 L18 204 L-12 226 Z" fill="#FFF4E3"/>',
    '<path d="M-12 226 L18 204 L26 212 L42 196 L48 204 L64 186 L70 194 L92 172 L112 160 L132 148" fill="none" stroke="#211B2E" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>',
    '<path d="M12 288 C40 306 82 302 108 278 C94 310 44 320 22 302 C10 292 2 278 4 262 Z" fill="#D85610" opacity=".85"/>',
    '<path d="M32 238 C44 248 58 248 70 242" fill="none" stroke="#211B2E" stroke-width="3.4" stroke-linecap="round"/>',
    '<path d="M46 262 C60 270 78 268 92 258" fill="none" stroke="#211B2E" stroke-width="3.4" stroke-linecap="round"/>',
    '</g>',
    '<path d="M116 292 C96 314 56 322 30 306 C2 290 -10 256 -2 224 C6 192 24 164 44 144 C46 138 52 134 58 132 C56 152 54 170 60 186 C72 170 88 160 106 158 C98 176 94 192 96 208 C104 200 114 196 124 194 L116 292 Z" fill="none" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/>',
    '</g>',

    /* BODY */
    '<g id="__P__body">',
    '<path d="M136 166 C118 176 102 196 94 224 C86 250 84 274 92 294 C98 310 122 314 152 314 L186 312 C200 310 210 298 212 280 C214 258 212 236 216 212 C218 194 212 178 200 168 Z" fill="#F26E1E" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<path d="M99 258 C102 278 112 294 128 303" fill="none" stroke="#D85610" stroke-width="6" stroke-linecap="round" opacity=".9"/>',
    '<path d="M148 164 C152 190 148 214 156 240 C161 252 166 262 170 276 C175 262 178 250 186 240 C194 226 202 214 207 198 C210 188 210 178 206 170 C190 182 164 180 148 164 Z" fill="#FFF4E3" stroke="#211B2E" stroke-width="3.8" stroke-linejoin="round"/>',
    '<path d="M170 274 C172 262 172 254 166 246" fill="none" stroke="#E4C9A6" stroke-width="3" stroke-linecap="round"/>',
    '</g>',

    /* LAPTOP */
    '<g id="__P__laptop">',
    '<ellipse id="__P__glowEl" cx="234" cy="266" rx="46" ry="50" fill="url(#__P__glow)" opacity=".6"/>',
    '<path d="M212 304 L256 286 L294 296 L252 313 Z" fill="#E2CBAE" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<path d="M212 297 L256 280 L294 290 L252 306 Z" fill="#FCEFDC" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<path d="M232 297 L252 288 M240 301 L266 290 M248 304 L272 294" fill="none" stroke="#211B2E" stroke-width="2.6" stroke-linecap="round" opacity=".42"/>',
    '<path d="M256 280 L294 290 L285 214 L247 202 Z" fill="#141A2E" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<path d="M247 202 L255 205 L293 216 L285 214 Z" fill="#FFF1DC" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<path d="M285 214 L294 290 L302 292 L293 216 Z" fill="#FFF1DC" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<g fill="none" stroke-linecap="round">',
    '<path d="M258 236 L264 241 L258 244" stroke="#FF9B45" stroke-width="3"/>',
    '<path d="M270 243 L283 248" stroke="#FFF4E3" stroke-width="3"/>',
    '<path d="M256 252 L275 261" stroke="#FFF4E3" stroke-width="2.8" opacity=".7"/>',
    '<path d="M261 265 L274 272" stroke="#FFF4E3" stroke-width="2.8" opacity=".45"/>',
    '</g>',
    '<path id="__P__scrCursor" d="M278 260 L285 263" stroke="#FF9B45" stroke-width="4" stroke-linecap="round"/>',
    '<g id="__P__scrCheck">',
    '<circle cx="282" cy="276" r="5.2" fill="#3ECF8E" stroke="#211B2E" stroke-width="2.2"/>',
    '<path d="M279.5 276.2 l1.9 2.1 l3.2 -4" fill="none" stroke="#123024" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
    '</g>',
    '</g>',

    /* ARMS + PAWS */
    '<g id="__P__arms" fill="none" stroke-linecap="round">',
    '<g id="__P__armFar">',
    '<path d="M206 224 C222 238 242 258 256 276" stroke="#211B2E" stroke-width="22"/>',
    '<path d="M206 224 C222 238 242 258 256 276" stroke="#F26E1E" stroke-width="15"/>',
    '<circle cx="207" cy="225" r="11.5" fill="#F26E1E" stroke="none"/>',
    '</g>',
    '<g id="__P__armNear">',
    '<path d="M206 230 C214 246 226 266 236 284" stroke="#211B2E" stroke-width="25"/>',
    '<path d="M206 230 C214 246 226 266 236 284" stroke="#F26E1E" stroke-width="17.5"/>',
    '<circle cx="207" cy="231" r="13" fill="#F26E1E" stroke="none"/>',
    '</g>',
    '<g id="__P__pawFar">',
    '<ellipse cx="257" cy="282" rx="9.6" ry="7.8" fill="#2B1F2F" stroke="#17131F" stroke-width="3.2" transform="rotate(-18 257 282)"/>',
    '<path d="M254.5 279.5 l4.6 -1.8 M258.2 283 l4.6 -1.8" stroke="#5B4760" stroke-width="2"/>',
    '</g>',
    '<g id="__P__pawNear">',
    '<ellipse cx="237" cy="288" rx="10.2" ry="8.2" fill="#2B1F2F" stroke="#17131F" stroke-width="3.2" transform="rotate(-18 237 288)"/>',
    '<path d="M234.2 285.2 l4.8 -1.9 M238 288.8 l4.8 -1.9" stroke="#5B4760" stroke-width="2.1"/>',
    '</g>',
    '</g>',

    /* HEAD */
    '<g id="__P__head">',
    '<g id="__P__earL">',
    '<path d="M112 86 C100 60 104 28 120 8 C137 20 151 42 158 68 L154 88 Z" fill="#F26E1E" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<path d="M120 8 C114 15 109 25 107 36 L136 28 C132 20 126 13 120 8 Z" fill="#2B1F2F" stroke="#211B2E" stroke-width="3.6" stroke-linejoin="round"/>',
    '<path d="M121 78 C115 60 117 46 122 36 C131 44 138 57 143 74 L138 84 Z" fill="#FFD1AC" stroke="#211B2E" stroke-width="3.2" stroke-linejoin="round"/>',
    '</g>',
    '<g id="__P__earR">',
    '<path d="M190 84 C191 52 207 22 236 6 C247 30 243 62 226 92 Z" fill="#F26E1E" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<path d="M236 6 C226 14 218 24 212 36 L243 45 C244 30 242 16 236 6 Z" fill="#2B1F2F" stroke="#211B2E" stroke-width="3.6" stroke-linejoin="round"/>',
    '<path d="M200 84 C201 62 212 42 229 29 C236 42 234 60 224 82 Z" fill="#FFD1AC" stroke="#211B2E" stroke-width="3.2" stroke-linejoin="round"/>',
    '</g>',
    '<path d="M168 42 C196 42 218 54 230 74 C238 86 244 98 250 108 C258 114 262 118 264 124 C254 128 246 130 240 130 C248 136 254 142 258 150 C246 150 236 150 228 148 C232 156 234 162 234 168 C222 176 206 182 190 185 C182 187 166 187 156 185 C138 182 122 176 110 168 C102 164 96 162 92 158 C102 154 110 152 116 150 C106 146 96 142 84 138 C98 136 108 134 116 132 C104 128 94 122 84 116 C96 110 104 104 112 98 C116 86 124 72 136 60 C144 48 156 42 168 42 Z" fill="#FFF4E3"/>',
    '<g clip-path="url(#__P__headClip)">',
    '<path d="M70 10 L280 10 L280 118 C264 120 252 122 242 126 C234 134 222 140 210 138 C202 136 197 130 192 122 C189 114 186 106 183 99 C182 112 179 122 174 133 C168 122 165 112 162 99 C158 108 152 122 144 130 C134 138 120 140 108 134 C100 130 94 124 88 116 Z" fill="#F26E1E"/>',
    '<path d="M92 120 C100 128 110 134 122 134 M216 134 C226 134 234 130 240 124" fill="none" stroke="#D85610" stroke-width="3" stroke-linecap="round" opacity=".55"/>',
    '</g>',
    '<path d="M168 42 C196 42 218 54 230 74 C238 86 244 98 250 108 C258 114 262 118 264 124 C254 128 246 130 240 130 C248 136 254 142 258 150 C246 150 236 150 228 148 C232 156 234 162 234 168 C222 176 206 182 190 185 C182 187 166 187 156 185 C138 182 122 176 110 168 C102 164 96 162 92 158 C102 154 110 152 116 150 C106 146 96 142 84 138 C98 136 108 134 116 132 C104 128 94 122 84 116 C96 110 104 104 112 98 C116 86 124 72 136 60 C144 48 156 42 168 42 Z" fill="none" stroke="#211B2E" stroke-width="4.2" stroke-linejoin="round"/>',
    '<path d="M150 48 C150 37 158 26 172 18 C173 28 177 35 183 39 C188 31 194 27 202 27 C200 36 200 42 201 47 C194 44 186 44 180 46 C170 44 158 46 150 48 Z" fill="#F26E1E"/>',
    '<path d="M150 48 C150 37 158 26 172 18 C173 28 177 35 183 39 C188 31 194 27 202 27 C200 36 200 42 201 47" fill="none" stroke="#211B2E" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>',
    '<path d="M104 146 l11 1 M108 158 l11 -1 M232 142 l-11 2 M230 156 l-11 -1" stroke="#211B2E" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>',
    '<g fill="#C98A5A" opacity=".85">',
    '<circle cx="124" cy="142" r="1.7"/><circle cx="131" cy="147" r="1.5"/><circle cx="121" cy="149" r="1.4"/>',
    '<circle cx="222" cy="140" r="1.7"/><circle cx="215" cy="146" r="1.5"/><circle cx="225" cy="147" r="1.4"/>',
    '</g>',
    '<g id="__P__blush" opacity=".5">',
    '<ellipse cx="116" cy="138" rx="9" ry="5" fill="#FF8C6E"/><ellipse cx="230" cy="136" rx="9" ry="5" fill="#FF8C6E"/>',
    '</g>',
    '<g id="__P__eyeL" transform="translate(147 103)">',
    '<g id="__P__eyeOpenL">',
    '<path d="M0 -15 C8.5 -15 13.5 -7 13.5 1.5 C13.5 10.5 7.5 16 0 16 C-8.5 16 -13.5 9 -13.5 0 C-13.5 -9 -8.5 -15 0 -15 Z" fill="#1E1A2B"/>',
    '<g clip-path="url(#__P__eyeClip)"><ellipse cx="0" cy="9" rx="8.5" ry="6.5" fill="#8A4318"/></g>',
    '<circle cx="-4.8" cy="-6" r="5" fill="#FFF7EA"/><circle cx="4.8" cy="5.6" r="2.4" fill="#FFF7EA" opacity=".92"/>',
    '</g>',
    '<path id="__P__eyeClL" d="M-12.5 2 Q0 -10 12.5 2" fill="none" stroke="#1E1A2B" stroke-width="4.4" stroke-linecap="round" opacity="0"/>',
    '</g>',
    '<g id="__P__eyeR" transform="translate(193 99)">',
    '<g id="__P__eyeOpenR">',
    '<path d="M0 -15 C8.5 -15 13.5 -7 13.5 1.5 C13.5 10.5 7.5 16 0 16 C-8.5 16 -13.5 9 -13.5 0 C-13.5 -9 -8.5 -15 0 -15 Z" fill="#1E1A2B"/>',
    '<g clip-path="url(#__P__eyeClip)"><ellipse cx="0" cy="9" rx="8.5" ry="6.5" fill="#8A4318"/></g>',
    '<circle cx="-4.8" cy="-6" r="5" fill="#FFF7EA"/><circle cx="4.8" cy="5.6" r="2.4" fill="#FFF7EA" opacity=".92"/>',
    '</g>',
    '<path id="__P__eyeClR" d="M-12.5 2 Q0 -10 12.5 2" fill="none" stroke="#1E1A2B" stroke-width="4.4" stroke-linecap="round" opacity="0"/>',
    '</g>',
    '<g id="__P__brows" fill="none" stroke="#211B2E" stroke-width="4.2" stroke-linecap="round">',
    '<path d="M130 86 Q141 79 154 82"/><path d="M186 78 Q199 73 212 80"/>',
    '</g>',
    '<path d="M164 127.5 C169 124 179 124 184 127.5 C184 132.5 178.5 138 174 139 C169.5 138 164 132.5 164 127.5 Z" fill="#241826"/>',
    '<ellipse cx="169" cy="127.6" rx="3.4" ry="1.6" fill="#FFF4E3" opacity=".5" transform="rotate(-14 169 127.6)"/>',
    '<g id="__P__smile" fill="none" stroke="#211B2E" stroke-width="3.8" stroke-linecap="round">',
    '<path d="M174 139 L174 143.5"/><path d="M174 143.5 Q166.5 151 156.5 145"/><path d="M174 143.5 Q181.5 151 191.5 145"/>',
    '</g>',
    '<g id="__P__laugh" opacity="0">',
    '<path d="M164 146.5 Q174 142.5 184 146.5 Q182 159 174 161 Q166 159 164 146.5 Z" fill="#3A1D25" stroke="#211B2E" stroke-width="3.2" stroke-linejoin="round"/>',
    '<path d="M168.5 155.5 Q174 151.5 179.5 155.5 Q178.5 160 174 160.5 Q169.5 160 168.5 155.5 Z" fill="#FF8371"/>',
    '</g>',
    '</g>',

    /* little fox-side flourishes */
    '<g id="__P__wag" opacity="0" fill="none" stroke="#211B2E" stroke-width="3.4" stroke-linecap="round">',
    '<path d="M26 128 C36 119 48 115 60 117"/><path d="M34 138 C42 132 50 129 59 129"/>',
    '</g>',
    '<g id="__P__sparkA" transform="translate(284 184)" fill="#FFE2A8" stroke="#211B2E" stroke-width="3" stroke-linejoin="round">',
    '<path d="M0 -10 C1.3 -3.4 3.4 -1.3 10 0 C3.4 1.3 1.3 3.4 0 10 C-1.3 3.4 -3.4 1.3 -10 0 C-3.4 -1.3 -1.3 -3.4 0 -10 Z"/>',
    '</g>',
    '</svg>'
  ].join('');

  /* ------------------------------------------------------------------ *
   *  Scoped styles (inside the stage shadow root)
   * ------------------------------------------------------------------ */
  var CSS = `
.rs-root{position:absolute;inset:0;overflow:hidden;border-radius:inherit;background-color:#F8DFCB;
  background-image:
    radial-gradient(circle at var(--d1,11px) var(--d1,11px), rgba(66,42,28,.22) 0, rgba(66,42,28,.22) var(--dr1,1.1px), rgba(66,42,28,0) calc(var(--dr1,1.1px) + .9px)),
    radial-gradient(circle at var(--d5,55px) var(--d5,55px), rgba(226,94,24,.6) 0, rgba(226,94,24,.6) var(--dr5,1.7px), rgba(226,94,24,0) calc(var(--dr5,1.7px) + .9px));
  background-size: var(--dot,22px) var(--dot,22px), calc(var(--dot,22px) * 5) calc(var(--dot,22px) * 5);
  background-position: center center;
  --mono: ui-monospace, "SF Mono", SFMono-Regular, "JetBrains Mono", "Cascadia Code", Menlo, Consolas, "Liberation Mono", "Courier New", monospace;
  --sans: "Avenir Next", "Segoe UI", "Helvetica Neue", Arial, system-ui, sans-serif;
  --ink:#211B2E; --tx:#F8F2E6;
  --accent:#FF9848; --accent-soft:rgba(255,152,72,.2); --accent-edge:rgba(255,152,72,.5); --accent-ink:#2B1708;
  font-family:var(--mono);color:#211B2E;text-align:left;line-height:1.2;letter-spacing:normal;text-transform:none;font-style:normal;font-weight:400;direction:ltr;word-spacing:normal;text-decoration:none;text-indent:0;
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;user-select:none;-webkit-user-select:none;
  contain:layout paint;
}
.rs-root *,.rs-root *::before,.rs-root *::after{box-sizing:border-box;margin:0;padding:0;border:0;background:none;font:inherit;color:inherit;letter-spacing:inherit;text-transform:inherit;list-style:none;box-shadow:none;}
.rs-root svg{display:block;overflow:visible;}
.rs-root i{font-style:normal;}

.rs-root[data-kind="prompt"]{--accent:#FFC65C;--accent-soft:rgba(255,198,92,.17);--accent-edge:rgba(255,198,92,.5);--accent-ink:#2C2008;}
.rs-root[data-kind="keys"]{--accent:#FF8069;--accent-soft:rgba(255,128,105,.18);--accent-edge:rgba(255,128,105,.5);--accent-ink:#2D120C;}
.rs-root[data-kind="flow"]{--accent:#57DBAC;--accent-soft:rgba(87,219,172,.16);--accent-edge:rgba(87,219,172,.48);--accent-ink:#0B261E;}
.rs-root[data-kind="settings"]{--accent:#9BB8FF;--accent-soft:rgba(155,184,255,.17);--accent-edge:rgba(155,184,255,.48);--accent-ink:#111A30;}

/* ---------- artboard ---------- */
.rs-board{position:absolute;left:50%;top:50%;width:710px;height:390px;transform:translate(-50%,-50%) scale(var(--s,1));transform-origin:center center;}
.rs-board::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:
    radial-gradient(330px 270px at 152px 128px, rgba(255,247,234,.94) 0%, rgba(255,247,234,0) 100%),
    radial-gradient(300px 250px at 112px 330px, rgba(242,163,95,.26) 0%, rgba(242,163,95,0) 100%),
    radial-gradient(360px 310px at 566px 328px, rgba(236,160,100,.24) 0%, rgba(236,160,100,0) 100%);
}
.rs-deco{position:absolute;inset:0;z-index:1;pointer-events:none;}
.rs-sp{position:absolute;transform-origin:50% 50%;}
.rs-sp svg{width:100%;height:100%;}

/* ---------- fox scene ---------- */
.rs-foxwrap{position:absolute;left:0;bottom:0;width:328px;height:340px;z-index:2;}
.rs-fox{position:absolute;inset:0;width:100%;height:100%;}

/* ---------- terminal window ---------- */
.rs-winwrap{position:absolute;left:330px;top:24px;width:358px;height:332px;z-index:4;}
.rs-card{position:absolute;inset:0;border-radius:17px;}
.rs-card-a{background:#F26E1E;border:2.5px solid var(--ink);transform:translate(7px,6px) rotate(var(--ra,-1.6deg));box-shadow:0 14px 22px -12px rgba(94,40,8,.5);}
.rs-card-b{border:2.5px solid rgba(33,27,46,.7);transform:translate(-6px,3px) rotate(var(--rb,2.2deg));}
.rs-win{position:absolute;inset:0;border-radius:16px;overflow:hidden;background:linear-gradient(180deg,#1F243E 0%,#181C33 55%,#121528 100%);
  border:2.5px solid #151222;
  box-shadow:0 3px 0 var(--ink), 0 24px 34px -14px rgba(96,42,10,.52), inset 0 1px 0 rgba(255,255,255,.14);}
.rs-bar{position:relative;height:38px;padding:0 12px 0 13px;display:flex;align-items:center;gap:9px;
  background:linear-gradient(180deg,rgba(255,255,255,.085),rgba(255,255,255,.015));border-bottom:1.5px solid rgba(255,255,255,.085);}
.rs-dots{flex:none;display:flex;align-items:center;gap:6px;}
.rs-d{width:11px;height:11px;border-radius:50%;border:1.8px solid #14111F;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.3), inset -1px -1.5px 0 rgba(0,0,0,.2);}
.rs-d1{background:#FF6B5E;} .rs-d2{background:#FFC24B;} .rs-d3{background:#45D18F;}
.rs-label{flex:1 1 auto;min-width:0;font:600 12.5px/1 var(--mono);letter-spacing:.15px;color:rgba(248,243,233,.9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.rs-badge{flex:none;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--accent-soft);border:1.5px solid var(--accent-edge);color:var(--accent);}
.rs-badge .rs-ic{display:none;width:14px;height:14px;}
.rs-badge .rs-ic svg{width:14px;height:14px;}
[data-kind="terminal"] .rs-ic-terminal,[data-kind="prompt"] .rs-ic-prompt,[data-kind="keys"] .rs-ic-keys,[data-kind="flow"] .rs-ic-flow,[data-kind="settings"] .rs-ic-settings{display:block;}

.rs-body{position:absolute;left:0;right:0;top:38px;bottom:0;padding:14px 18px 15px;display:flex;flex-direction:column;
  font-family:var(--mono);font-size:16.5px;line-height:1.46;color:var(--tx);}

.rs-cmd{flex:none;display:flex;align-items:flex-start;gap:9px;}
.rs-chev{flex:none;width:15px;height:15px;margin-top:5px;color:var(--accent);filter:drop-shadow(0 0 6px var(--accent-soft));}
.rs-cmdtext{position:relative;flex:1 1 auto;min-width:0;min-height:1.46em;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font-weight:600;letter-spacing:.1px;color:#FCF7EC;}
.rs-ghost{position:absolute;left:0;top:0;right:0;color:rgba(248,242,230,.2);pointer-events:none;}
.rs-typed{position:relative;}
.rs-cursor{position:absolute;left:0;top:0;width:.52em;height:1.08em;border-radius:2px;background:var(--accent);box-shadow:0 0 10px var(--accent-soft);}

.rs-mid{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;justify-content:center;margin:6px 0;}
.rs-k{display:none;flex:none;}
[data-kind="terminal"] .rs-k-terminal,[data-kind="prompt"] .rs-k-prompt,[data-kind="keys"] .rs-k-keys,[data-kind="flow"] .rs-k-flow,[data-kind="settings"] .rs-k-settings{display:block;}

.rs-res{flex:none;display:flex;align-items:flex-start;gap:9px;font-weight:600;letter-spacing:.1px;}
[data-kind="prompt"] .rs-res{display:none;}
.rs-out{flex:1 1 auto;min-width:0;min-height:1.46em;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;color:#FBF6EA;}
.rs-outwrap{position:relative;flex:1 1 auto;min-width:0;min-height:1.46em;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;}
.rs-outwrap .rs-out{display:inline;white-space:inherit;min-height:0;}
.rs-chev2{display:none;}
.rs-cursor2{display:none;}
[data-next="1"] .rs-chev2{display:block;}
[data-next="1"] .rs-checkwrap-m{display:none;}
[data-next="1"] .rs-cursor2{display:block;}
[data-next="1"] .rs-out{color:#FCF7EC;}
[data-next="1"] .rs-rail.is-done i.is-on{background:var(--accent);}
[data-next="1"] .rs-rail.is-done i.is-head{background:#FFE0BA;box-shadow:0 0 8px var(--accent-soft);}
.rs-checkwrap{position:relative;flex:none;width:24px;height:24px;margin-top:1px;}
.rs-ring{position:absolute;inset:-3px;border-radius:50%;border:2.5px solid #4EDCA4;opacity:0;pointer-events:none;}
.rs-check{position:absolute;inset:0;border-radius:50%;border:2.2px solid rgba(248,242,230,.3);background:rgba(248,242,230,.05);display:flex;align-items:center;justify-content:center;color:transparent;opacity:0;}
.rs-check svg{width:14px;height:14px;}
.rs-checkwrap.is-on .rs-check{background:#45D695;border-color:#16261F;color:#0F241C;box-shadow:0 2px 0 rgba(10,20,16,.55), 0 0 14px rgba(78,220,164,.35);}

/* ---------- terminal kind: hand-off track + progress rail ---------- */
.rs-track{position:relative;height:28px;margin-bottom:11px;}
.rs-tic{position:absolute;top:50%;width:24px;height:24px;margin-top:-12px;display:flex;align-items:center;justify-content:center;border-radius:8px;background:rgba(248,242,230,.07);border:1.5px solid rgba(248,242,230,.16);color:rgba(248,242,230,.8);}
.rs-tic svg{width:15px;height:15px;}
.rs-tic-a{left:0;color:var(--accent);border-color:var(--accent-edge);background:var(--accent-soft);}
.rs-tic-b{right:0;}
.rs-track-line{position:absolute;left:32px;right:32px;top:50%;height:2px;margin-top:-1px;background-image:repeating-linear-gradient(90deg,rgba(248,242,230,.25) 0 4px,transparent 4px 9px);border-radius:2px;}
.rs-pkt{position:absolute;top:50%;left:28px;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-radius:50%;background:var(--accent);border:2px solid #14172A;box-shadow:0 0 0 4px var(--accent-soft);opacity:0;}
.rs-rail{display:flex;align-items:center;gap:4px;height:10px;}
.rs-rail i{flex:1 1 0;height:7px;border-radius:4px;background:rgba(248,242,230,.14);}
.rs-rail i.is-on{background:var(--accent);}
.rs-rail i.is-head{background:#FFE0BA;box-shadow:0 0 8px var(--accent-soft);}
.rs-rail.is-done i.is-on{background:#45D695;}
.rs-rail.is-done i.is-head{background:#8FF0C8;box-shadow:none;}

/* ---------- prompt kind: Rayu reply card ---------- */
.rs-reply{position:relative;border-radius:14px;background:linear-gradient(180deg,#262D4E 0%,#1D233F 100%);border:1.5px solid rgba(248,242,230,.13);border-left:4px solid var(--accent);
  padding:11px 13px 12px 13px;display:flex;flex-direction:column;gap:8px;
  box-shadow:0 12px 20px -14px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.07);}
.rs-reply-top{display:flex;align-items:center;gap:7px;height:19px;}
.rs-avatar{flex:none;width:19px;height:19px;border-radius:50%;background:#F26E1E;border:1.8px solid #14111F;display:flex;align-items:center;justify-content:center;color:#FFF4E3;}
.rs-avatar svg{width:11px;height:11px;}
.rs-shim{height:5px;border-radius:3px;background:rgba(248,242,230,.22);}
.rs-shim.s1{width:46px;} .rs-shim.s2{width:22px;opacity:.6;}
.rs-reply-area{position:relative;min-height:48px;}
.rs-reply-ghost{position:absolute;left:0;top:6px;right:0;display:flex;flex-direction:column;gap:7px;}
.rs-reply-ghost i{display:block;height:9px;border-radius:5px;background:rgba(248,242,230,.1);}
.rs-reply-ghost i:first-child{width:82%;} .rs-reply-ghost i:last-child{width:52%;}
.rs-thinking{position:absolute;left:2px;top:8px;display:flex;gap:6px;opacity:0;}
.rs-thinking i{width:8px;height:8px;border-radius:50%;background:var(--accent);}
.rs-reply-body{position:relative;display:flex;align-items:flex-start;gap:9px;opacity:0;}
.rs-reply-body .rs-out{font-size:15.5px;line-height:1.45;font-weight:600;}
.rs-reply-body .rs-checkwrap{width:22px;height:22px;margin-top:0;}
.rs-reply-body .rs-check svg{width:13px;height:13px;}

/* ---------- keys kind ---------- */
.rs-keys{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:9px 6px;padding:3px 0 8px;}
.rs-keywrap{display:inline-flex;align-items:center;gap:6px;}
.rs-key{display:inline-flex;align-items:center;justify-content:center;height:42px;min-width:52px;max-width:150px;padding:0 15px;border-radius:11px;
  background:#FFF2DF;color:#241C30;border:2.5px solid var(--ink);
  box-shadow:0 5px 0 var(--ink), 0 11px 12px -6px rgba(0,0,0,.5);
  font:800 15px/1 var(--mono);letter-spacing:.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.rs-key.is-lit{background:#FFE2BF;}
.rs-key.is-down{transform:translateY(4px);box-shadow:0 1px 0 var(--ink), 0 3px 6px -2px rgba(0,0,0,.4);background:var(--accent);color:var(--accent-ink);}
.rs-plus{font:800 15px/1 var(--mono);color:rgba(248,242,230,.55);}

/* ---------- flow kind ---------- */
.rs-flow{position:relative;height:60px;margin:0 2px;}
.rs-flow-line{position:absolute;left:22px;right:22px;top:50%;height:2.5px;margin-top:-1.25px;border-radius:2px;
  background-image:repeating-linear-gradient(90deg,rgba(248,242,230,.28) 0 5px,transparent 5px 11px);}
.rs-flow-fill{position:absolute;left:22px;top:50%;height:2.5px;margin-top:-1.25px;width:0;border-radius:2px;background:linear-gradient(90deg,rgba(87,219,172,.35),var(--accent));}
.rs-bead{position:absolute;top:50%;left:22px;width:15px;height:15px;margin:-7.5px 0 0 -7.5px;border-radius:50%;background:var(--accent);border:2.5px solid #14172A;box-shadow:0 0 0 4px var(--accent-soft), 0 3px 8px rgba(0,0,0,.4);opacity:0;}
.rs-flow-in{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 2px;}
.rs-node{position:relative;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:#1A1F38;border:2px solid rgba(248,242,230,.28);color:rgba(248,242,230,.62);}
.rs-node svg{width:19px;height:19px;}
.rs-node.is-on{background:var(--accent);border-color:#14172A;color:var(--accent-ink);box-shadow:0 0 0 4px var(--accent-soft);transform:scale(1.08);}
.rs-node .rs-tick{position:absolute;top:-6px;right:-6px;width:17px;height:17px;border-radius:50%;background:#45D695;border:2px solid #14172A;display:flex;align-items:center;justify-content:center;color:#0F241C;opacity:0;transform:scale(.3);}
.rs-node .rs-tick svg{width:9px;height:9px;}
.rs-node.is-done .rs-tick{opacity:1;transform:scale(1);}

/* ---------- settings kind ---------- */
.rs-set{display:flex;flex-direction:column;gap:7px;padding:9px 11px 10px;border-radius:12px;background:rgba(248,242,230,.055);border:1.5px solid rgba(248,242,230,.1);}
.rs-set-row{display:flex;align-items:center;gap:9px;height:22px;}
.rs-set-ic{flex:none;width:17px;height:17px;display:flex;align-items:center;justify-content:center;color:var(--accent);}
.rs-set-ic svg{width:16px;height:16px;}
.rs-set-name{flex:1 1 auto;min-width:0;font:600 13px/1 var(--mono);color:#F3EDE0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.1px;}
.rs-toggle{position:relative;flex:none;width:38px;height:21px;border-radius:11px;background:rgba(248,242,230,.16);border:1.5px solid rgba(248,242,230,.22);}
.rs-toggle-fill{position:absolute;inset:-1.5px;border-radius:11px;background:#45D695;opacity:0;}
.rs-toggle-knob{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#FFF6E8;box-shadow:0 1px 2px rgba(0,0,0,.45);}
.rs-slider{position:relative;flex:1 1 auto;height:6px;border-radius:3px;background:rgba(248,242,230,.15);margin:0 6px;}
.rs-slider-fill{position:absolute;left:0;top:0;bottom:0;width:20%;border-radius:3px;background:linear-gradient(90deg,#6E8FE0,var(--accent));}
.rs-slider-knob{position:absolute;top:50%;left:20%;width:15px;height:15px;margin:-7.5px 0 0 -7.5px;border-radius:50%;background:#FFF6E8;border:2px solid #14172A;box-shadow:0 2px 4px rgba(0,0,0,.45);}
.rs-seg{flex:1 1 auto;display:flex;gap:4px;}
.rs-seg i{flex:1 1 0;height:18px;border-radius:6px;background:rgba(248,242,230,.13);}
.rs-seg i.is-on{background:var(--accent);}

/* ================================================================== *
 *  Compact artboard (330 x 250) — used for narrow / small stages
 * ================================================================== */
.rs-root[data-size="sm"] .rs-board{width:330px;height:250px;}
.rs-root[data-size="sm"] .rs-board::before{background:
    radial-gradient(170px 140px at 40px 142px, rgba(255,247,234,.95) 0%, rgba(255,247,234,0) 100%),
    radial-gradient(150px 140px at 24px 236px, rgba(242,163,95,.28) 0%, rgba(242,163,95,0) 100%),
    radial-gradient(200px 190px at 296px 232px, rgba(236,160,100,.25) 0%, rgba(236,160,100,0) 100%);}
.rs-root[data-size="sm"] .rs-foxwrap{left:-1px;bottom:0;width:104px;height:108px;}

.rs-root[data-size="sm"] .rs-winwrap{left:103px;top:11px;width:219px;height:172px;}
.rs-root[data-size="sm"] .rs-card{border-radius:11px;}
.rs-root[data-size="sm"] .rs-card-a{border-width:2px;transform:translate(4px,3px) rotate(var(--ra,-1.6deg));}
.rs-root[data-size="sm"] .rs-card-b{border-width:2px;transform:translate(-3px,2px) rotate(var(--rb,2.2deg));}
.rs-root[data-size="sm"] .rs-win{border-radius:10px;border-width:2px;box-shadow:0 2px 0 var(--ink), 0 12px 16px -8px rgba(96,42,10,.5), inset 0 1px 0 rgba(255,255,255,.12);}
.rs-root[data-size="sm"] .rs-bar{height:25px;padding:0 7px 0 8px;gap:5px;}
.rs-root[data-size="sm"] .rs-dots{gap:4px;}
.rs-root[data-size="sm"] .rs-d{width:8px;height:8px;border-width:1.4px;}
.rs-root[data-size="sm"] .rs-label{font-size:9.5px;letter-spacing:.1px;}
.rs-root[data-size="sm"] .rs-badge{width:17px;height:17px;border-width:1.2px;}
.rs-root[data-size="sm"] .rs-badge .rs-ic,
.rs-root[data-size="sm"] .rs-badge .rs-ic svg{width:10px;height:10px;}

.rs-root[data-size="sm"] .rs-body{top:25px;padding:7px 10px 8px;font-size:11.5px;line-height:1.42;}
.rs-root[data-size="sm"] .rs-cmd{gap:6px;}
.rs-root[data-size="sm"] .rs-chev{width:10px;height:10px;margin-top:3.5px;}
.rs-root[data-size="sm"] .rs-cursor{width:.5em;border-radius:1.5px;box-shadow:none;}
.rs-root[data-size="sm"] .rs-mid{margin:3px 0;}
.rs-root[data-size="sm"] .rs-res{gap:6px;}
.rs-root[data-size="sm"] .rs-checkwrap{width:16px;height:16px;margin-top:1.5px;}
.rs-root[data-size="sm"] .rs-check{border-width:1.8px;}
.rs-root[data-size="sm"] .rs-check svg{width:9px;height:9px;}
.rs-root[data-size="sm"] .rs-ring{inset:-2px;border-width:2px;}

.rs-root[data-size="sm"] .rs-track{height:19px;margin-bottom:6px;}
.rs-root[data-size="sm"] .rs-tic{width:17px;height:17px;margin-top:-8.5px;border-radius:6px;border-width:1.2px;}
.rs-root[data-size="sm"] .rs-tic svg{width:10px;height:10px;}
.rs-root[data-size="sm"] .rs-track-line{left:22px;right:22px;height:1.5px;background-image:repeating-linear-gradient(90deg,rgba(248,242,230,.25) 0 3px,transparent 3px 7px);}
.rs-root[data-size="sm"] .rs-pkt{left:19px;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-width:1.6px;box-shadow:0 0 0 2.5px var(--accent-soft);}
.rs-root[data-size="sm"] .rs-rail{gap:3px;height:6px;}
.rs-root[data-size="sm"] .rs-rail i{height:4.5px;border-radius:2.5px;}

.rs-root[data-size="sm"] .rs-reply{border-radius:9px;border-left-width:3px;padding:6px 7px 7px 8px;gap:4px;box-shadow:0 6px 10px -8px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.06);}
.rs-root[data-size="sm"] .rs-reply-top{height:13px;gap:5px;}
.rs-root[data-size="sm"] .rs-avatar{width:13px;height:13px;border-width:1.4px;}
.rs-root[data-size="sm"] .rs-avatar svg{width:8px;height:8px;}
.rs-root[data-size="sm"] .rs-shim{height:4px;border-radius:2px;}
.rs-root[data-size="sm"] .rs-shim.s1{width:32px;} .rs-root[data-size="sm"] .rs-shim.s2{width:15px;}
.rs-root[data-size="sm"] .rs-reply-area{min-height:33px;}
.rs-root[data-size="sm"] .rs-reply-ghost{top:4px;gap:5px;}
.rs-root[data-size="sm"] .rs-reply-ghost i{height:6px;border-radius:3px;}
.rs-root[data-size="sm"] .rs-thinking{top:5px;gap:4px;}
.rs-root[data-size="sm"] .rs-thinking i{width:6px;height:6px;}
.rs-root[data-size="sm"] .rs-reply-body{gap:5px;}
.rs-root[data-size="sm"] .rs-reply-body .rs-out{font-size:11px;line-height:1.42;}
.rs-root[data-size="sm"] .rs-reply-body .rs-checkwrap{width:15px;height:15px;margin-top:0;}
.rs-root[data-size="sm"] .rs-reply-body .rs-check svg{width:8px;height:8px;}

.rs-root[data-size="sm"] .rs-keys{gap:5px 4px;padding:1px 0 4px;}
.rs-root[data-size="sm"] .rs-keywrap{gap:4px;}
.rs-root[data-size="sm"] .rs-key{height:25px;min-width:28px;max-width:88px;padding:0 8px;border-radius:7px;border-width:1.8px;box-shadow:0 3px 0 var(--ink), 0 5px 6px -3px rgba(0,0,0,.5);font-size:10px;font-weight:800;}
.rs-root[data-size="sm"] .rs-key.is-down{transform:translateY(2.5px);box-shadow:0 0.5px 0 var(--ink);}
.rs-root[data-size="sm"] .rs-plus{font-size:10px;}

.rs-root[data-size="sm"] .rs-flow{height:40px;margin:0 1px;}
.rs-root[data-size="sm"] .rs-flow-line,
.rs-root[data-size="sm"] .rs-flow-fill{left:14px;right:14px;height:2px;margin-top:-1px;}
.rs-root[data-size="sm"] .rs-bead{left:14px;width:10px;height:10px;margin:-5px 0 0 -5px;border-width:1.8px;box-shadow:0 0 0 2.5px var(--accent-soft);}
.rs-root[data-size="sm"] .rs-flow-in{padding:0 1px;}
.rs-root[data-size="sm"] .rs-node{width:26px;height:26px;border-width:1.6px;}
.rs-root[data-size="sm"] .rs-node svg{width:12px;height:12px;}
.rs-root[data-size="sm"] .rs-node .rs-tick{top:-4px;right:-4px;width:11px;height:11px;border-width:1.5px;}
.rs-root[data-size="sm"] .rs-node .rs-tick svg{width:6px;height:6px;}

.rs-root[data-size="sm"] .rs-set{gap:4px;padding:6px 7px;border-radius:8px;border-width:1.2px;}
.rs-root[data-size="sm"] .rs-set-row{height:15px;gap:6px;}
.rs-root[data-size="sm"] .rs-set-row3{display:none;}
.rs-root[data-size="sm"] .rs-set-ic{width:12px;height:12px;}
.rs-root[data-size="sm"] .rs-set-ic svg{width:11px;height:11px;}
.rs-root[data-size="sm"] .rs-set-name{font-size:9.5px;}
.rs-root[data-size="sm"] .rs-toggle{width:26px;height:15px;border-radius:8px;border-width:1.2px;}
.rs-root[data-size="sm"] .rs-toggle-fill{border-radius:8px;inset:-1.2px;}
.rs-root[data-size="sm"] .rs-toggle-knob{top:1.6px;left:1.6px;width:9.4px;height:9.4px;}
.rs-root[data-size="sm"] .rs-slider{height:4px;border-radius:2px;margin:0 4px;}
.rs-root[data-size="sm"] .rs-slider-knob{width:10px;height:10px;margin:-5px 0 0 -5px;border-width:1.5px;}

/* compact + long text: keep everything on two lines and inside the window */
.rs-root[data-size="sm"][data-dense="1"] .rs-body{font-size:10px;line-height:1.44;}
.rs-root[data-size="sm"][data-dense="1"] .rs-chev{width:9px;height:9px;margin-top:3px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-cmd{gap:5px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-res{gap:4px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-checkwrap{width:14px;height:14px;margin-top:1px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-reply{padding:5px 5px 6px 6px;gap:3px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-reply-top{height:11px;gap:4px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-avatar{width:11px;height:11px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-reply-area{min-height:29px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-reply-body{gap:3px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-reply-body .rs-out{font-size:10px;line-height:1.44;}
.rs-root[data-size="sm"][data-dense="1"] .rs-reply-body .rs-checkwrap{width:13px;height:13px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-key{height:23px;min-width:24px;padding:0 6px;font-size:9.5px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-keys{gap:4px 3px;padding:0 0 3px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-flow{height:33px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-node{width:23px;height:23px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-node svg{width:11px;height:11px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-set{padding:5px 7px;gap:3px;}
.rs-root[data-size="sm"][data-dense="1"] .rs-set-row{height:13px;}
`;
  /* Note: --ksm is read by JS for the toggle knob travel. */
  CSS += `
.rs-root[data-size="sm"]{--travel:11.5px;}
.rs-root{--travel:18px;}
`;

  /* ------------------------------------------------------------------ *
   *  Markup
   * ------------------------------------------------------------------ */
  function markup(uid) {
    var cells = '';
    for (var i = 0; i < RAIL_N; i++) cells += '<i></i>';
    var nodes = '';
    for (var n = 0; n < 4; n++) {
      nodes += '<span class="rs-node" data-node="' + n + '">' + NODE_ICONS[n] + '<span class="rs-tick">' + ICO_TICK + '</span></span>';
    }
    return '<style>' + CSS + '</style>' +
      '<div class="rs-root" data-kind="terminal" data-size="lg" role="img" aria-label="RayuCode lesson illustration">' +
        '<div class="rs-board">' +
          '<div class="rs-deco" aria-hidden="true"></div>' +
          '<div class="rs-foxwrap" aria-hidden="true">' + FOX_SVG.split('__P__').join(uid) + '</div>' +
          '<div class="rs-winwrap">' +
            '<div class="rs-card rs-card-b" aria-hidden="true"></div>' +
            '<div class="rs-card rs-card-a" aria-hidden="true"></div>' +
            '<div class="rs-win">' +
              '<div class="rs-bar">' +
                '<span class="rs-dots" aria-hidden="true"><i class="rs-d rs-d1"></i><i class="rs-d rs-d2"></i><i class="rs-d rs-d3"></i></span>' +
                '<span class="rs-label"></span>' +
                '<span class="rs-badge" aria-hidden="true">' +
                  '<span class="rs-ic rs-ic-terminal">' + ICON.terminal + '</span>' +
                  '<span class="rs-ic rs-ic-prompt">' + ICON.prompt + '</span>' +
                  '<span class="rs-ic rs-ic-keys">' + ICON.keys + '</span>' +
                  '<span class="rs-ic rs-ic-flow">' + ICON.flow + '</span>' +
                  '<span class="rs-ic rs-ic-settings">' + ICON.settings + '</span>' +
                '</span>' +
              '</div>' +
              '<div class="rs-body">' +
                '<div class="rs-cmd">' +
                  '<svg class="rs-chev" viewBox="0 0 15 15" aria-hidden="true"><path d="M2.2 2.4 L8 8 L2.2 13.6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                  '<span class="rs-cmdtext"><span class="rs-ghost" aria-hidden="true"></span><span class="rs-typed"></span><span class="rs-cursor"></span></span>' +
                '</div>' +
                '<div class="rs-mid">' +
                  '<div class="rs-k rs-k-terminal">' +
                    '<div class="rs-track">' +
                      '<span class="rs-tic rs-tic-a">' + ICO_LAPTOP + '</span>' +
                      '<span class="rs-track-line"></span>' +
                      '<span class="rs-pkt"></span>' +
                      '<span class="rs-tic rs-tic-b">' + ICO_TERM + '</span>' +
                    '</div>' +
                    '<div class="rs-rail">' + cells + '</div>' +
                  '</div>' +
                  '<div class="rs-k rs-k-prompt">' +
                    '<div class="rs-reply">' +
                      '<div class="rs-reply-top">' +
                        '<span class="rs-avatar">' + ICO_AVATAR + '</span>' +
                        '<span class="rs-shim s1"></span><span class="rs-shim s2"></span>' +
                      '</div>' +
                      '<div class="rs-reply-area">' +
                        '<div class="rs-reply-ghost"><i></i><i></i></div>' +
                        '<div class="rs-thinking"><i></i><i></i><i></i></div>' +
                        '<div class="rs-reply-body">' +
                          '<span class="rs-out"></span>' +
                          '<span class="rs-checkwrap rs-checkwrap-r"><span class="rs-ring"></span><span class="rs-check">' + ICO_CHECK + '</span></span>' +
                        '</div>' +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                  '<div class="rs-k rs-k-keys"><div class="rs-keys"></div></div>' +
                  '<div class="rs-k rs-k-flow"><div class="rs-flow">' +
                    '<span class="rs-flow-line"></span><span class="rs-flow-fill"></span><span class="rs-bead"></span>' +
                    '<div class="rs-flow-in">' + nodes + '</div>' +
                  '</div></div>' +
                  '<div class="rs-k rs-k-settings"><div class="rs-set">' +
                    '<div class="rs-set-row">' +
                      '<span class="rs-set-ic">' + ICO_SET1 + '</span>' +
                      '<span class="rs-set-name"></span>' +
                      '<span class="rs-toggle"><span class="rs-toggle-fill"></span><span class="rs-toggle-knob"></span></span>' +
                    '</div>' +
                    '<div class="rs-set-row">' +
                      '<span class="rs-set-ic">' + ICO_SET2 + '</span>' +
                      '<span class="rs-slider"><span class="rs-slider-fill"></span><span class="rs-slider-knob"></span></span>' +
                    '</div>' +
                    '<div class="rs-set-row rs-set-row3">' +
                      '<span class="rs-set-ic">' + ICO_SET3 + '</span>' +
                      '<span class="rs-seg"><i class="is-on"></i><i></i><i></i></span>' +
                    '</div>' +
                  '</div></div>' +
                '</div>' +
                '<div class="rs-res">' +
                  '<svg class="rs-chev rs-chev2" viewBox="0 0 15 15" aria-hidden="true"><path d="M2.2 2.4 L8 8 L2.2 13.6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                  '<span class="rs-checkwrap rs-checkwrap-m"><span class="rs-ring"></span><span class="rs-check">' + ICO_CHECK + '</span></span>' +
                  '<span class="rs-outwrap"><span class="rs-out"></span><span class="rs-cursor rs-cursor2"></span></span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  Stage factory
   * ------------------------------------------------------------------ */
  function createRayuStage(container) {
    if (!container || typeof container.appendChild !== 'function') {
      throw new TypeError('createRayuStage(container): a DOM element is required');
    }
    var uid = 'rs' + (++uidSeq) + '-';
    var host = doc.createElement('div');
    host.setAttribute('data-rayu-stage', '');
    host.style.cssText = 'position:relative;display:block;width:100%;height:100%;aspect-ratio:710/390;min-width:0;min-height:0;';
    var shadow = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    shadow.innerHTML = markup(uid);
    container.appendChild(host);

    var root = shadow.querySelector('.rs-root');
    var board = shadow.querySelector('.rs-board');
    var decoEl = shadow.querySelector('.rs-deco');
    var winwrap = shadow.querySelector('.rs-winwrap');
    var labelEl = shadow.querySelector('.rs-label');
    var ghostEl = shadow.querySelector('.rs-ghost');
    var typedEl = shadow.querySelector('.rs-typed');
    var cmdtextEl = shadow.querySelector('.rs-cmdtext');
    var outwrapEl = shadow.querySelector('.rs-outwrap');
    var cursorEl = shadow.querySelector('.rs-cursor');
    var outRes = shadow.querySelector('.rs-res .rs-out');
    var cursor2El = shadow.querySelector('.rs-cursor2');
    var outReply = shadow.querySelector('.rs-reply-body .rs-out');
    var resCheck = shadow.querySelector('.rs-checkwrap-m');
    var replyCheck = shadow.querySelector('.rs-checkwrap-r');
    var railEl = shadow.querySelector('.rs-rail');
    var railCells = railEl.children;
    var pktEl = shadow.querySelector('.rs-pkt');
    var ticB = shadow.querySelector('.rs-tic-b');
    var trackA = shadow.querySelector('.rs-tic-a');
    var keysEl = shadow.querySelector('.rs-keys');
    var replyEl = shadow.querySelector('.rs-reply');
    var replyGhost = shadow.querySelector('.rs-reply-ghost');
    var thinkingEl = shadow.querySelector('.rs-thinking');
    var thinkDots = thinkingEl.children;
    var replyBody = shadow.querySelector('.rs-reply-body');
    var flowFill = shadow.querySelector('.rs-flow-fill');
    var beadEl = shadow.querySelector('.rs-bead');
    var nodeEls = shadow.querySelectorAll('.rs-node');
    var setName = shadow.querySelector('.rs-set-name');
    var togFill = shadow.querySelector('.rs-toggle-fill');
    var togKnob = shadow.querySelector('.rs-toggle-knob');
    var slFill = shadow.querySelector('.rs-slider-fill');
    var slKnob = shadow.querySelector('.rs-slider-knob');
    var segEls = shadow.querySelectorAll('.rs-seg i');

    var F = {};
    function g(id) { return shadow.getElementById(uid + id); }
    ['tail', 'body', 'laptop', 'glowEl', 'scrCursor', 'scrCheck', 'arms', 'pawFar', 'pawNear',
      'head', 'earL', 'earR', 'eyeOpenL', 'eyeOpenR', 'eyeClL', 'eyeClR', 'brows', 'smile', 'laugh',
      'blush', 'wag', 'sparkA'].forEach(function (k) { F[k] = g(k); });

    var state = {
      step: null, input: '', output: '', kind: '', label: '',
      keySig: '', keyEls: [],
      idx: -1, sm: null, decoKey: '',
      c: {}            // cached strings for cheap diffing
    };
    var sparkEls = [];
    var curRange = doc.createRange ? doc.createRange() : null;

    /* Place an absolute caret right after `count` characters of `textEl` (Range API,
       so the caret never wraps onto a line of its own). */
    function placeCaret(containerEl, textEl, count, cursorEl2) {
      var s = state.scale || 1;
      var fs = state.fsCmd || 16.5;
      var tn = textEl.firstChild;
      var box = containerEl.getBoundingClientRect();
      var cx = 0, cy = 0, h = fs * 1.1;
      if (curRange && tn && tn.nodeType === 3 && tn.length > 0) {
        var n = Math.max(0, Math.min(count, tn.length));
        if (n > 0) {
          curRange.setStart(tn, n - 1); curRange.setEnd(tn, n);
          var r = curRange.getBoundingClientRect();
          cx = (r.right - box.left) / s; cy = (r.top - box.top) / s + (r.height / s - h) / 2;
        } else {
          curRange.setStart(tn, 0); curRange.setEnd(tn, 1);
          var r0 = curRange.getBoundingClientRect();
          cx = (r0.left - box.left) / s; cy = (r0.top - box.top) / s + (r0.height / s - h) / 2;
        }
      } else {
        cy = Math.max(0, ((state.lineCmd || (fs * 1.46)) - h) / 2);
      }
      cursorEl2.style.left = Math.max(0, cx).toFixed(2) + 'px';
      cursorEl2.style.top = Math.max(0, cy).toFixed(2) + 'px';
    }

    /* ---------- sizing ---------- */
    function fit() {
      var w = host.clientWidth || 0, h = host.clientHeight || 0;
      if (w < 24 || h < 24) { w = 710; h = 390; }
      var sLg = Math.min(w / 710, h / 390);
      var sm = !(sLg >= 0.72 && w >= 470);
      var aw = sm ? 330 : 710, ah = sm ? 250 : 390;
      var s = Math.min(w / aw, h / ah);
      if (!isFinite(s) || s <= 0) s = 1;
      var baseDot = sm ? 16 : 22;
      root.setAttribute('data-size', sm ? 'sm' : 'lg');
      state.scale = s;
      if (global.getComputedStyle) {
        var cs = global.getComputedStyle(cmdtextEl);
        state.fsCmd = parseFloat(cs.fontSize) || (sm ? 11.5 : 16.5);
        state.lineCmd = parseFloat(cs.lineHeight) || state.fsCmd * 1.46;
      }
      state.caretDirty = true;
      state.c.c1 = -1;
      state.c.c2 = -1;
      root.style.setProperty('--s', s.toFixed(4));
      root.style.setProperty('--dot', (baseDot * s).toFixed(2) + 'px');
      root.style.setProperty('--d1', (baseDot * s / 2).toFixed(2) + 'px');
      root.style.setProperty('--d5', (baseDot * s * 2.5).toFixed(2) + 'px');
      root.style.setProperty('--dr1', Math.max(0.9, 1.05 * s).toFixed(2) + 'px');
      root.style.setProperty('--dr5', Math.max(1.4, 1.75 * s).toFixed(2) + 'px');
      if (state.sm !== sm) { state.sm = sm; state.decoKey = ''; }
    }

    /* ---------- decorations (seeded by step index) ---------- */
    function decoSvg(item) {
      var stroke = '#3A2A22';
      if (item.t === 'star') {
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.2 C13.3 7.6 16.4 10.7 22.8 12 C16.4 13.3 13.3 16.4 12 22.8 C10.7 16.4 7.6 13.3 1.2 12 C7.6 10.7 10.7 7.6 12 1.2 Z" fill="' + (item.fill ? '#F26E1E' : '#FFE3B8') + '" stroke="' + stroke + '" stroke-width="2" stroke-linejoin="round"/></svg>';
      }
      if (item.t === 'plus') {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="' + stroke + '" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 2.5 V21.5 M2.5 12 H21.5"/></svg>';
      }
      if (item.t === 'ring') {
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="' + stroke + '" stroke-width="2.2"/><circle cx="12" cy="12" r="2.6" fill="#F26E1E"/></svg>';
      }
      if (item.t === 'arc') {
        return '<svg viewBox="0 0 46 20" fill="none" stroke="' + stroke + '" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M3 14 C12 5 24 3 42 8"/><path d="M10 18 C18 12 28 11 40 14" opacity=".55"/></svg>';
      }
      return '';
    }

    function rebuildDeco(idx) {
      var sm = !!state.sm;
      var key = idx + '|' + (sm ? 's' : 'l');
      if (state.decoKey === key) return;
      state.decoKey = key;
      var rnd = mulberry32(1013 + idx * 7919 + (sm ? 37 : 11));
      var items = [];
      if (!sm) {
        items.push({ t: 'star', x: 14 + rnd() * 12, y: 10 + rnd() * 10, s: 28 + rnd() * 4, rot: -12 + rnd() * 24, fill: true, k: 1.9 });
        items.push({ t: 'plus', x: 58 + rnd() * 14, y: 30 + rnd() * 10, s: 13, rot: rnd() * 24, k: 2.6 });
        items.push({ t: 'ring', x: 84 + rnd() * 6, y: 8 + rnd() * 8, s: 11, rot: 0, k: 3.1 });
        items.push({ t: 'star', x: 294 + rnd() * 8, y: 54 + rnd() * 14, s: 13, rot: 8 + rnd() * 18, fill: false, k: 2.2 });
        items.push({ t: 'star', x: 350 + rnd() * 80, y: 365 + rnd() * 8, s: 15 + rnd() * 3, rot: 6 + rnd() * 20, fill: true, k: 2.9 });
        items.push({ t: 'plus', x: 478 + rnd() * 70, y: 367 + rnd() * 8, s: 11, rot: 10 + rnd() * 22, k: 1.7 });
        items.push({ t: 'arc', x: 560 + rnd() * 40, y: 364 + rnd() * 8, s: 46, rot: 0, k: 3.6 });
        items.push({ t: 'ring', x: 654 + rnd() * 30, y: 364 + rnd() * 8, s: 10, rot: 0, k: 2.4 });
      } else {
        items.push({ t: 'star', x: 11 + rnd() * 7, y: 12 + rnd() * 8, s: 15 + rnd() * 3, rot: -10 + rnd() * 20, fill: true, k: 1.9 });
        items.push({ t: 'plus', x: 39 + rnd() * 9, y: 34 + rnd() * 10, s: 9, rot: rnd() * 24, k: 2.6 });
        items.push({ t: 'ring', x: 64 + rnd() * 10, y: 12 + rnd() * 8, s: 8, rot: 0, k: 3.1 });
        items.push({ t: 'star', x: 112 + rnd() * 20, y: 203 + rnd() * 9, s: 11, rot: 6 + rnd() * 20, fill: true, k: 2.9 });
        items.push({ t: 'arc', x: 170 + rnd() * 26, y: 212 + rnd() * 8, s: 34, rot: 0, k: 3.6 });
        items.push({ t: 'plus', x: 252 + rnd() * 20, y: 207 + rnd() * 8, s: 7, rot: 10 + rnd() * 20, k: 1.7 });
        items.push({ t: 'ring', x: 292 + rnd() * 12, y: 222 + rnd() * 6, s: 7, rot: 0, k: 2.4 });
      }
      var html = '';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var w = it.s, h = it.t === 'arc' ? it.s * 20 / 46 : it.s;
        html += '<span class="rs-sp" data-k="' + it.k + '" style="left:' + it.x.toFixed(1) + 'px;top:' + it.y.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px">' +
          '<span style="display:block;width:100%;height:100%;transform:rotate(' + it.rot.toFixed(1) + 'deg)">' + decoSvg(it) + '</span></span>';
      }
      decoEl.innerHTML = html;
      sparkEls = [];
      for (var j = 0; j < decoEl.children.length; j++) {
        var el = decoEl.children[j];
        sparkEls.push({ el: el, inner: el.firstChild, k: parseFloat(el.getAttribute('data-k')) || 2, rot: items[j].rot });
      }
    }

    /* ---------- per-step data ---------- */
    function applyStep(step) {
      var kind = KINDS[step.kind] ? step.kind : 'terminal';
      state.kind = kind;
      state.label = clean(step.label, 26) || 'RayuCode';
      state.input = clean(step.input, 54);
      state.output = clean(step.output, 54);
      state.followUp = kind === 'terminal' && isFollowUpCommand(state.input, state.output);
      root.setAttribute('data-kind', kind);
      root.setAttribute('data-next', state.followUp ? '1' : '0');
      state.dense = (state.input.length + state.output.length) > 88;
      root.setAttribute('data-dense', state.dense ? '1' : '0');
      root.setAttribute('aria-label', state.label);
      labelEl.textContent = state.label;
      ghostEl.textContent = state.input;
      setName.textContent = state.input;
      state.c.keySig = '';
      state.c.out = '';
      state.c.ck = '';
      state.c.ring = '';
      state.c.cur2 = '';
      state.c.c1 = -1;
      state.c.c2 = -1;
      state.c.text = '';
      state.c.rail = '';
      state.c.flow = '';
      state.c.seg = '';
      state.c.cls = '';
      typedEl.textContent = '';
      outRes.textContent = '';
      outReply.textContent = '';
      cursorEl.style.opacity = '1';
      state.c.eo = -1;
      // keycaps
      var keys = parseKeys(state.input);
      var sig = keys.join('\u0001');
      state.keySig = sig;
      keysEl.textContent = '';
      state.keyEls = [];
      for (var i = 0; i < keys.length; i++) {
        if (i > 0) {
          var plus = doc.createElement('i');
          plus.className = 'rs-plus';
          plus.textContent = '+';
          keysEl.appendChild(plus);
        }
        var wrap = doc.createElement('span');
        wrap.className = 'rs-keywrap';
        var cap = doc.createElement('span');
        cap.className = 'rs-key';
        cap.textContent = keys[i];
        wrap.appendChild(cap);
        keysEl.appendChild(wrap);
        state.keyEls.push(cap);
      }
      railEl.classList.remove('is-done');
      F.scrCheck.setAttribute('opacity', '0');
      newStep = true;
    }

    /* ---------- main render ---------- */
    var newStep = false;

    function render(step, progress, index, reducedMotion) {
      if (!step || typeof step !== 'object') step = FALLBACK_STEP;
      var reduced = !!reducedMotion;
      var p = toNum(progress, 0);
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      if (reduced) p = 1;
      var idx = Math.floor(toNum(index, 0));
      idx = ((idx % 4) + 4) % 4;

      var sKind = KINDS[step.kind] ? step.kind : 'terminal';
      var sIn = step.input == null ? '' : String(step.input);
      var sOut = step.output == null ? '' : String(step.output);
      var sLab = step.label == null ? '' : String(step.label);
      if (state.step !== step || state.rawIn !== sIn || state.rawOut !== sOut || state.rawKind !== sKind || state.rawLab !== sLab) {
        state.step = step; state.rawIn = sIn; state.rawOut = sOut; state.rawKind = sKind; state.rawLab = sLab;
        applyStep(step);
      }
      if (state.tiltIdx !== idx) {
        state.tiltIdx = idx;
        state.dir = idx % 2 ? -1 : 1;
        state.phase = idx;
      }
      rebuildDeco(idx);

      var kind = state.kind;
      var input = state.input, output = state.output;
      var IN_LEN = input.length, OUT_LEN = output.length;

      /* --- timeline --- */
      var typeRaw = seg(p, 0.055, 0.44);
      var typeFrac = easeInOutQuad(typeRaw);
      var inCount = Math.round(IN_LEN * typeFrac);
      var ent = bell(p, 0.50, 0.05);
      var outT0 = kind === 'flow' ? 0.62 : kind === 'prompt' ? 0.585 : 0.56;
      var outFrac = easeInOutQuad(seg(p, outT0, 0.83));
      var outCount = Math.round(OUT_LEN * outFrac);
      var doneT = seg(p, 0.83, 0.91);
      var checkScale = Math.max(0, easeOutBack(doneT));
      var checkOp = smoothstep(0, 0.22, doneT);
      var happy = smoothstep(0.84, 0.93, p);
      var settle = 1 - easeOutCubic(seg(p, 0, 0.16));

      /* --- window position & backdrop cards --- */
      var wtr = 'translate3d(0,' + (settle * 6).toFixed(2) + 'px,0)';
      if (state.c.wtr !== wtr) { winwrap.style.transform = wtr; state.c.wtr = wtr; }
      var dir = state.dir || 1;
      var ra = (dir * (-1.5 + settle * 3.4)).toFixed(2) + 'deg';
      var rb = (dir * (2.1 - settle * 2.6)).toFixed(2) + 'deg';
      if (state.c.ra !== ra) { winwrap.style.setProperty('--ra', ra); winwrap.style.setProperty('--rb', rb); state.c.ra = ra; }

      /* --- command line --- */
      var typed = input.slice(0, inCount);
      if (state.c.text !== typed) { typedEl.textContent = typed; state.c.text = typed; }
      if (state.caretDirty || state.c.c1 !== inCount) {
        placeCaret(cmdtextEl, typedEl, inCount, cursorEl);
        state.c.c1 = inCount;
        state.caretDirty = false;
      }
      var follow = kind === 'terminal' && !!state.followUp;
      var curOp;
      if (p < 0.44) curOp = 1;
      else if (p < 0.56) curOp = (Math.floor((p - 0.44) * 42) % 2 === 0) ? 1 : 0.12;
      else if (follow) curOp = 0;
      else if (p < 0.94) curOp = (Math.floor((p - 0.56) * 22) % 2 === 0) ? 0.62 : 0.1;
      else curOp = 0.38;
      var curS = curOp.toFixed(2);
      if (state.c.cur !== curS) { cursorEl.style.opacity = curS; state.c.cur = curS; }
      var cur2Op = 0;
      if (follow) {
        if (p < outT0) cur2Op = 0;
        else if (p < 0.83) cur2Op = 1;
        else if (p < 0.94) cur2Op = (Math.floor((p - 0.83) * 30) % 2 === 0) ? 1 : 0.15;
        else cur2Op = 0.82;
      }
      var cur2S = cur2Op.toFixed(2);
      if (state.c.cur2 !== cur2S) { cursor2El.style.opacity = cur2S; state.c.cur2 = cur2S; }
      var chevS = 'scale(' + (1 + 0.28 * ent).toFixed(3) + ')';
      if (state.c.chev !== chevS) { shadow.querySelector('.rs-chev').style.transform = chevS; shadow.querySelector('.rs-chev').style.opacity = (0.72 + 0.28 * smoothstep(0.03, 0.12, p)).toFixed(2); state.c.chev = chevS; }

      /* --- output + check --- */
      var isPrompt = kind === 'prompt';
      var outEl = isPrompt ? outReply : outRes;
      var checkWrap = isPrompt ? replyCheck : resCheck;
      var outStr = output.slice(0, outCount);
      var outKey = (isPrompt ? 'p' : 'm') + outStr;
      if (state.c.out !== outKey) {
        outRes.textContent = isPrompt ? '' : outStr;
        outReply.textContent = isPrompt ? outStr : '';
        state.c.out = outKey;
        state.c.c2 = -1;
      }
      if (follow && state.c.c2 !== outCount) {
        placeCaret(outwrapEl, outRes, outCount, cursor2El);
        state.c.c2 = outCount;
      }
      var checkOn = doneT > 0 && !follow;
      var ckScale = follow ? 0 : checkScale;
      var ckOp = follow ? 0 : checkOp;
      var onCls = checkOn ? ' is-on' : '';
      var ck = 'translate(0,' + (checkOn ? 0 : 1).toFixed(2) + 'px) scale(' + ckScale.toFixed(3) + ')';
      if (state.c.ck !== ck + onCls) {
        resCheck.classList.toggle('is-on', checkOn);
        replyCheck.classList.toggle('is-on', checkOn);
        [resCheck, replyCheck].forEach(function (w) {
          var c = w.querySelector('.rs-check');
          c.style.transform = 'scale(' + ckScale.toFixed(3) + ')';
          c.style.opacity = ckOp.toFixed(3);
        });
        state.c.ck = ck + onCls;
      }
      var rp = follow ? 0 : seg(p, 0.83, 0.97);
      var ringOp = (rp > 0 && rp < 1) ? (0.65 * (1 - rp)) : 0;
      var ringS = (rp > 0 && rp < 1) ? ('scale(' + (1 + 2.1 * rp).toFixed(3) + ')') : 'scale(1)';
      if (state.c.ring !== ringS) {
        [resCheck, replyCheck].forEach(function (w) {
          var r = w.querySelector('.rs-ring');
          r.style.transform = ringS;
          r.style.opacity = ringOp.toFixed(3);
        });
        state.c.ring = ringS;
      }

      /* --- kind specific blocks --- */
      if (kind === 'terminal') {
        var runFrac = seg(p, 0.50, 0.83);
        var filled = Math.round(runFrac * RAIL_N);
        var rKey = filled + (runFrac >= 1 ? 'd' : 'r');
        if (state.c.rail !== rKey) {
          for (var ci = 0; ci < RAIL_N; ci++) {
            var cc = railCells[ci];
            var cls = ci < filled ? ('is-on' + (ci === filled - 1 && runFrac < 1 ? ' is-head' : '')) : '';
            if (cc.className !== cls) cc.className = cls;
          }
          railEl.classList.toggle('is-done', runFrac >= 1);
          state.c.rail = rKey;
        }
        var pk = easeInOutCubic(seg(p, 0.45, 0.62));
        pktEl.style.left = 'calc(28px + (100% - 56px) * ' + pk.toFixed(4) + ')';
        pktEl.style.opacity = (smoothstep(0.43, 0.47, p) * (1 - smoothstep(0.59, 0.64, p))).toFixed(3);
        var arr = bell(p, 0.63, 0.055);
        ticB.style.transform = 'scale(' + (1 + 0.18 * arr).toFixed(3) + ')';
        ticB.style.borderColor = arr > 0.2 ? 'var(--accent-edge)' : '';
        ticB.style.background = arr > 0.2 ? 'var(--accent-soft)' : '';
        ticB.style.color = arr > 0.2 ? 'var(--accent)' : '';
        trackA.style.transform = 'scale(' + (1 + 0.1 * ent).toFixed(3) + ')';
      } else if (kind === 'keys') {
        var kEls = state.keyEls, kn = kEls.length;
        var enterDown = ent > 0.42;
        for (var ki = 0; ki < kn; ki++) {
          var local = typeRaw * kn - ki;
          var down = (typeRaw > 0.0001 && typeRaw < 1 && local >= 0 && local < 0.62) || enterDown;
          var lit = typeRaw >= (ki + 0.62) / kn || p >= 0.5;
          var kc = 'rs-key' + (lit ? ' is-lit' : '') + (down ? ' is-down' : '');
          if (kEls[ki].className !== kc) kEls[ki].className = kc;
        }
      } else if (kind === 'flow') {
        var beadFrac = easeInOutCubic(seg(p, 0.50, 0.83));
        var started = p >= 0.49;
        beadEl.style.left = 'calc(22px + (100% - 44px) * ' + beadFrac.toFixed(4) + ')';
        flowFill.style.width = 'calc((100% - 44px) * ' + beadFrac.toFixed(4) + ')';
        beadEl.style.opacity = started ? '1' : '0';
        var POS = [0, 0.34, 0.67, 1];
        for (var ni = 0; ni < 4; ni++) {
          var isOn = started && beadFrac >= POS[ni] - 0.02;
          var isDone = started && (ni === 3 ? beadFrac >= 0.995 : beadFrac >= POS[ni] + 0.14);
          var nc = 'rs-node' + (isOn ? ' is-on' : '') + (isDone ? ' is-done' : '');
          if (nodeEls[ni].className !== nc) nodeEls[ni].className = nc;
        }
      } else if (kind === 'settings') {
        var sp = easeInOutCubic(seg(p, 0.12, 0.72));
        var travel = state.sm ? 11.5 : 18;
        togFill.style.opacity = sp.toFixed(3);
        togKnob.style.transform = 'translateX(' + (sp * travel).toFixed(2) + 'px)';
        var sl = easeInOutCubic(seg(p, 0.20, 0.80));
        var pct = 18 + 74 * sl;
        slFill.style.width = pct.toFixed(2) + '%';
        slKnob.style.left = pct.toFixed(2) + '%';
        var segIdx = sp < 0.36 ? 0 : sp < 0.70 ? 1 : 2;
        if (state.c.seg !== segIdx) {
          for (var si = 0; si < segEls.length; si++) segEls[si].className = si === segIdx ? 'is-on' : '';
          state.c.seg = segIdx;
        }
      } else if (kind === 'prompt') {
        replyGhost.style.opacity = (1 - smoothstep(0.46, 0.50, p)).toFixed(3);
        var thOp = smoothstep(0.49, 0.515, p) * (1 - smoothstep(0.565, 0.59, p));
        thinkingEl.style.opacity = thOp.toFixed(3);
        for (var ti = 0; ti < 3; ti++) {
          var bounce = Math.max(0, Math.sin(p * 205 + ti * 0.85)) * 3.4 * thOp;
          thinkDots[ti].style.transform = 'translateY(' + (-bounce).toFixed(2) + 'px)';
        }
        var rv = easeOutCubic(seg(p, 0.55, 0.62));
        replyEl.style.transform = 'translateY(' + ((1 - rv) * 7).toFixed(2) + 'px)';
        replyEl.style.opacity = (0.62 + 0.38 * smoothstep(0.0, 0.3, p) + 0.0 * rv).toFixed(3);
        replyBody.style.opacity = smoothstep(0.565, 0.60, p).toFixed(3);
      }

      /* --- fox --- */
      var typingE = smoothstep(0.05, 0.09, p) * (1 - smoothstep(0.42, 0.48, p));
      var runE = smoothstep(0.50, 0.54, p) * (1 - smoothstep(0.83, 0.87, p));
      var typedCharsF = IN_LEN * typeFrac;
      var tapGate = smoothstep(0.01, 0.05, typeRaw) * (1 - smoothstep(0.965, 1, typeRaw));
      var tapNear = Math.max(0, Math.sin(typedCharsF * Math.PI)) * tapGate + 0.85 * ent;
      var tapFar = Math.max(0, Math.sin(typedCharsF * Math.PI + Math.PI / 2)) * tapGate + 0.85 * ent;
      var hop = bell(p, 0.885, 0.055);
      var hopY = 7.5 * hop;
      var liftNear = 6 * bell(p, 0.90, 0.065);
      var phase = state.phase || 0;

      var wagAmp = 1.1 + 1.5 * typingE + 0.8 * runE + 2.7 * happy;
      var wag = Math.sin(p * 56 + phase * 1.9 + 0.6) * wagAmp;
      F.tail.setAttribute('transform', 'translate(0 ' + (-hopY).toFixed(2) + ') rotate(' + wag.toFixed(2) + ' 102 286)');
      F.body.setAttribute('transform', 'translate(0 ' + (-hopY).toFixed(2) + ')');
      F.arms.setAttribute('transform', 'translate(0 ' + (-hopY).toFixed(2) + ')');
      F.pawFar.setAttribute('transform', 'translate(0 ' + (tapFar * 3).toFixed(2) + ')');
      F.pawNear.setAttribute('transform', 'translate(0 ' + (tapNear * 3 - liftNear).toFixed(2) + ')');

      var tilt = (phase % 2 ? 1.0 : -1.0) + 0.9 * (tapNear - tapFar) + 0.5 * Math.sin(p * 20) * typingE - 3.6 * happy + 1.4 * hop;
      F.head.setAttribute('transform', 'translate(0 ' + (-hopY).toFixed(2) + ') rotate(' + tilt.toFixed(2) + ' 176 168)');
      var earWig = 1.4 * Math.sin(p * 30) * typingE;
      F.earL.setAttribute('transform', 'rotate(' + (-4.5 * happy - earWig).toFixed(2) + ' 128 76)');
      F.earR.setAttribute('transform', 'rotate(' + (4.5 * happy + earWig).toFixed(2) + ' 216 76)');
      F.brows.setAttribute('transform', 'translate(0 ' + (-3.0 * happy + 0.5 * (tapNear - tapFar)).toFixed(2) + ')');

      /* eyes: natural blinks, then happy closed arcs on success */
      var eo = 1;
      if (!reduced) {
        var bl = Math.max(bell(p, 0.04, 0.022), bell(p, 0.485, 0.02), bell(p, 0.79, 0.02));
        eo = 1 - 0.94 * bl;
      }
      var happyEye = reduced ? 1 : smoothstep(0.845, 0.915, p);
      eo = Math.min(eo, 1 - happyEye);
      var eoS = eo.toFixed(3);
      if (state.c.eo !== eoS) {
        var eoF = parseFloat(eoS);
        var tr = 'scale(1 ' + eoS + ')';
        F.eyeOpenL.setAttribute('transform', tr);
        F.eyeOpenR.setAttribute('transform', tr);
        var vis = eoF < 0.07 ? '0' : '1';
        F.eyeOpenL.style.opacity = vis;
        F.eyeOpenR.style.opacity = vis;
        var arcOp = (1 - smoothstep(0.1, 0.42, eoF)).toFixed(3);
        F.eyeClL.setAttribute('opacity', arcOp);
        F.eyeClR.setAttribute('opacity', arcOp);
        state.c.eo = eoS;
      }
      F.smile.setAttribute('opacity', (1 - smoothstep(0.2, 0.7, happy)).toFixed(3));
      F.laugh.setAttribute('opacity', smoothstep(0.2, 0.7, happy).toFixed(3));
      F.blush.setAttribute('opacity', (0.5 + 0.28 * happy).toFixed(3));
      F.wag.setAttribute('opacity', (Math.min(1, Math.max(0, (Math.abs(wag) - 0.85) / 2.2)) * 0.85).toFixed(3));

      /* laptop */
      var glowOp = Math.min(1, 0.5 + 0.14 * (tapNear + tapFar) + 0.34 * happy + 0.1 * typingE);
      F.glowEl.setAttribute('opacity', glowOp.toFixed(3));
      var blinkScr = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p * 195 + 1.1));
      var stableScr = smoothstep(0.88, 0.96, p);
      F.scrCursor.setAttribute('opacity', (blinkScr * (1 - stableScr) + stableScr).toFixed(3));
      var pop = follow ? 0 : seg(p, 0.83, 0.92);
      var popS = Math.max(0, easeOutBack(pop));
      F.scrCheck.setAttribute('opacity', smoothstep(0, 0.3, pop).toFixed(3));
      F.scrCheck.setAttribute('transform', 'translate(282 276) scale(' + popS.toFixed(3) + ') translate(-282 -276)');
      var spA = 0.86 + 0.14 * Math.sin(p * 34 + 0.8) + 0.3 * happy;
      F.sparkA.setAttribute('transform', 'translate(284 184) rotate(' + (8 * Math.sin(p * 22)).toFixed(2) + ') scale(' + spA.toFixed(3) + ')');

      /* decorations twinkle */
      for (var q = 0; q < sparkEls.length; q++) {
        var spk = sparkEls[q];
        var sc = 0.9 + 0.1 * Math.sin(p * 30 * spk.k + q * 1.7) + 0.22 * happy;
        var rt = spk.rot + Math.sin(p * 22 * spk.k + q * 1.3) * 7 + happy * 9;
        var tf = 'rotate(' + rt.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
        if (spk.last !== tf) { spk.inner.style.transform = tf; spk.last = tf; }
      }
      newStep = false;
    }

    /* ---------- mount ---------- */
    var ro = null;
    if (typeof global.ResizeObserver === 'function') {
      ro = new global.ResizeObserver(function () { fit(); });
      ro.observe(host);
    } else {
      global.addEventListener('resize', fit);
    }
    fit();
    render(FALLBACK_STEP, 0, 0, false);
    return render;
  }

  global.createRayuStage = createRayuStage;
})(typeof window !== 'undefined' ? window : this);
