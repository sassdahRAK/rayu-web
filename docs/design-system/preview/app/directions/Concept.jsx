'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight, BarChart3, BookOpen, Check, ChevronRight, Copy, Terminal } from 'lucide-react';
import './concept.css';

const INSTALL = 'curl -fsSL https://rayucode.com/install | bash';

const RANGE_KEYS = ['7d', '30d', '90d'];

// Synthetic sample data for the example account. Not a real account.
const USAGE = {
  '7d': { requests: 148, tokens: '2.14M', sessions: 23, series: [12, 18, 9, 24, 31, 17, 37] },
  '30d': { requests: 612, tokens: '9.80M', sessions: 96, series: [38, 52, 47, 61, 55, 72, 68, 84, 63, 72] },
  '90d': { requests: 2034, tokens: '32.4M', sessions: 311, series: [120, 140, 155, 132, 168, 175, 190, 160, 178, 186, 205, 225] },
};
const MODEL_SHARE = [
  { name: 'Fast', pct: 46 },
  { name: 'Balanced', pct: 34 },
  { name: 'Deep', pct: 20 },
];
const SESSION_ROWS = [
  { id: 's-2481', key: 'rate', duration: '4m 12s', requests: 18 },
  { id: 's-2477', key: 'auth', duration: '2m 05s', requests: 9 },
  { id: 's-2469', key: 'explain', duration: '1m 38s', requests: 6 },
];

const COPY = {
  en: {
    brandHome: 'RayuCode home', navLabel: 'Surfaces',
    nav: { home: 'Home', docs: 'Docs', dashboard: 'Dashboard' },
    copy: 'Copy', copied: 'Copied', copyFailed: 'Copy failed',
    copyFail: 'Copy failed — select the command text and copy it manually.',
    stepWord: 'Step', ofWord: 'of', prevStep: 'Previous step',
    dayWord: 'Day', chartPoint: 'Period start (day)', chartPerPeriod: 'Requests per period',
    chartNote: 'Buckets: 1 day for 7 days, 3 days for 30, 7–8 days for 90.',
    chartHigh: 'high', chartLow: 'low', chartLatest: 'latest',
    viewData: 'View chart data',
    ctaDocs: 'Read getting started', ctaDash: 'See example dashboard',
    aKicker: 'Terminal-first coding agent',
    aTitle: 'A coding agent that shows its work.',
    aLead: 'RayuCode reads your repo, proposes a plan, edits files, and runs the checks. One session, keyboard in, diff out.',
    aFlowLabel: 'How a session runs',
    aFacts: ['macOS & Linux shell installer', 'Standalone Rust binary', 'Updates via rayu update'],
    docsTitle: 'Getting started',
    docsLead: 'Install RayuCode, start a session, and keep it current.',
    docsIndex: 'Guide steps', docsOnPage: 'On this page',
    docsNote: 'macOS and Linux · Windows uses the PowerShell installer',
    flowNote: 'Example output — illustrative, not a live session.',
    docsContinue: 'Continue to example dashboard',
    dashTitle: 'Usage', dashAccount: 'Example account',
    dashKicker: 'Workspace',
    synthetic: 'Synthetic data',
    rangeLabel: 'Usage range',
    ranges: ['7 days', '30 days', '90 days'],
    metrics: { requests: 'Requests', tokens: 'Tokens', sessions: 'Sessions' },
    dashModels: 'By model', dashModelShare: 'Share of requests',
    dashRecent: 'Recent sessions', dashColSession: 'Session', dashColRequests: 'Reqs',
    dashFootnote: 'Illustrative numbers for this design concept — not a real account.',
    dashDocs: 'Read getting started',
    dayLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    sessionTasks: { rate: 'Add rate limiting to /api/login', auth: 'Fix flaky auth test', explain: 'Explain this repository' },
    steps: [
      { key: 'install', label: 'Install', cmd: INSTALL, title: 'Install the CLI', body: 'On macOS and Linux, one command installs the standalone binary into ~/.local/bin — no sudo needed.' },
      { key: 'session', label: 'First session', cmd: 'rayu', title: 'Start a session', body: 'Run rayu inside your project folder, then describe the task in plain language. Approve the plan and each tool call before changes land.' },
      { key: 'update', label: 'Update', cmd: 'rayu update', title: 'Stay current', body: 'Built into the standalone binary: rayu update installs the latest release and verifies it with SHA-256.' },
    ],
    flow: [
      { label: 'Plan', title: 'Describe the task', body: 'Type what you want in plain language. RayuCode reads the relevant files and proposes a plan before touching anything.', lines: ['› Add rate limiting to /api/login', 'read 6 files · plan ready', '1 limiter middleware  2 route guard  3 tests'] },
      { label: 'Apply', title: 'Review every change', body: 'Each edit and command is a visible tool call. Approve, adjust, or redirect the agent as it works through the plan.', lines: ['edit app/api/login/route.ts  +14 −2', 'edit lib/rate-limit.ts  +38', 'run: npm test'] },
      { label: 'Verify', title: 'Ship a checked diff', body: 'RayuCode runs your tests and type checks, then reports what changed and what still needs attention.', lines: ['✓ 42 tests passed', '✓ tsc --noEmit', '3 files changed  +54 −2'] },
    ],
    bMasthead: 'Issue 26 · Terminal coding agent',
    bTitle: 'Watch it plan. Approve each edit. Read the diff.',
    bStandfirst: 'RayuCode is a terminal-native coding agent that plans in the open, edits with your approval, and verifies its own work. This issue walks one session end to end.',
    bContents: 'In this issue',
    bContentsItems: ['Follow one session', 'Read getting started', 'Inspect example usage'],
    bColophon: 'macOS & Linux · one command · no Node.js',
    bChapterKicker: 'Chapter 01 — One session, three movements',
    bStart: 'Start in one command.',
    bDocsKicker: 'Chapter 02 — Getting started',
    bDocsMargin: 'Standalone Rust binary · macOS, Linux, Windows',
    bDashKicker: 'The ledger — example account',
    bDashTitle: 'Usage',
    bDashModels: 'Share by model',
    cKicker: 'RayuCode · terminal coding agent',
    cTitle: 'Every task leaves a trail you can read.',
    cLead: 'RayuCode plans, edits, and verifies in your terminal — lighting each step as it goes.',
    cInstallLabel: 'Install · macOS & Linux (bash)',
    cFlowLabel: 'Follow the trail',
    cAlt: 'Luminous branching trails forming an angular fox head with workflow nodes',
    cTrailHint: 'Select a node or a step to see what happens.',
    cDocsKicker: 'Getting started',
    cDocsNote: 'Three stops: install → first session → update.',
    cDocsNext: 'Next stop — example dashboard',
    cDashKicker: 'Example account',
    cDashNote: 'A luminous trail over the selected range — synthetic sample data.',
  },
  km: {
    brandHome: 'ទំព័រដើម RayuCode', navLabel: 'ផ្ទាំងសាកល្បង',
    nav: { home: 'ទំព័រដើម', docs: 'ឯកសារ', dashboard: 'ផ្ទាំងគ្រប់គ្រង' },
    copy: 'ចម្លង', copied: 'បានចម្លង', copyFailed: 'ចម្លងមិនបាន',
    copyFail: 'ចម្លងមិនបាន — សូមជ្រើសអត្ថបទពាក្យបញ្ជា ហើយចម្លងដោយខ្លួនឯង។',
    stepWord: 'ជំហាន', ofWord: 'នៃ', prevStep: 'ជំហានមុន',
    dayWord: 'ថ្ងៃ', chartPoint: 'ថ្ងៃចាប់ផ្តើម', chartPerPeriod: 'សំណើក្នុងមួយរយៈ',
    chartNote: 'ការបែងចែក៖ ១ ថ្ងៃសម្រាប់ ៧ ថ្ងៃ, ៣ ថ្ងៃសម្រាប់ ៣០, ៧–៨ ថ្ងៃសម្រាប់ ៩០។',
    chartHigh: 'ខ្ពស់បំផុត', chartLow: 'ទាបបំផុត', chartLatest: 'ចុងក្រោយ',
    viewData: 'មើលទិន្នន័យក្រាហ្វិក',
    ctaDocs: 'អានការចាប់ផ្តើម', ctaDash: 'មើលផ្ទាំងគ្រប់គ្រងឧទាហរណ៍',
    aKicker: 'ភ្នាក់ងារសរសេរកូដដើម្បី Terminal',
    aTitle: 'ភ្នាក់ងារសរសេរកូដដែលបង្ហាញរាល់ជំហាន។',
    aLead: 'RayuCode អាន repo របស់អ្នក ស្នើផែនការ កែប្រែឯកសារ និងដំណើរការការត្រួតពិនិត្យ។ វគ្គតែមួយ វាយបញ្ចូល diff ចេញ។',
    aFlowLabel: 'របៀបដែលវគ្គមួយដំណើរការ',
    aFacts: ['macOS និង Linux (shell installer)', 'binary Rust ឯករាជ្យ', 'ធ្វើបច្ចុប្បន្នភាពតាម rayu update'],
    docsTitle: 'ការចាប់ផ្តើម',
    docsLead: 'ដំឡើង RayuCode ចាប់ផ្តើមវគ្គមួយ និងរក្សាវាឱ្យទាន់សម័យ។',
    docsIndex: 'ជំហានណែនាំ', docsOnPage: 'ក្នុងទំព័រនេះ',
    docsNote: 'macOS និង Linux · Windows ប្រើ PowerShell installer',
    flowNote: 'លទ្ធផលឧទាហរណ៍ — គ្រាន់តែបង្ហាញ មិនមែនវគ្គផ្ទាល់ទេ។',
    docsContinue: 'បន្តទៅផ្ទាំងគ្រប់គ្រងឧទាហរណ៍',
    dashTitle: 'ការប្រើប្រាស់', dashAccount: 'គណនីឧទាហរណ៍',
    dashKicker: 'កន្លែងការងារ',
    synthetic: 'ទិន្នន័យសាកល្បង',
    rangeLabel: 'រយៈពេលប្រើប្រាស់',
    ranges: ['៧ ថ្ងៃ', '៣០ ថ្ងៃ', '៩០ ថ្ងៃ'],
    metrics: { requests: 'សំណើ', tokens: 'តូខេន', sessions: 'វគ្គ' },
    dashModels: 'តាមម៉ូដែល', dashModelShare: 'ចំណែកសំណើ',
    dashRecent: 'វគ្គថ្មីៗ', dashColSession: 'វគ្គ', dashColRequests: 'សំណើ',
    dashFootnote: 'លេខឧទាហរណ៍សម្រាប់គំនិតរចនានេះ — មិនមែនគណនីពិតទេ។',
    dashDocs: 'អានការចាប់ផ្តើម',
    dayLabels: ['ចន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហ', 'សុក្រ', 'សៅរ៍', 'អាទិត្យ'],
    sessionTasks: { rate: 'បន្ថែមការកំណត់អត្រាទៅ /api/login', auth: 'ជួសជុលតេស្ត auth មិនស្ថិតស្ថេរ', explain: 'ពន្យល់ repo នេះ' },
    steps: [
      { key: 'install', label: 'ដំឡើង', cmd: INSTALL, title: 'ដំឡើង CLI', body: 'លើ macOS និង Linux ពាក្យបញ្ជាមួយដំឡើង binary ឯករាជ្យទៅ ~/.local/bin — គ្មាន sudo។' },
      { key: 'session', label: 'វគ្គដំបូង', cmd: 'rayu', title: 'ចាប់ផ្តើមវគ្គមួយ', body: 'ដំណើរការ rayu ក្នុងថតគម្រោង រួចពិពណ៌នាកិច្ចការជាភាសាធម្មតា។ សូមអនុម័តផែនការ និងការហៅឧបករណ៍នីមួយៗ មុនការផ្លាស់ប្តូរត្រូវបានអនុវត្ត។' },
      { key: 'update', label: 'ធ្វើបច្ចុប្បន្នភាព', cmd: 'rayu update', title: 'រក្សាឱ្យទាន់សម័យ', body: 'មានក្នុង binary ឯករាជ្យ៖ rayu update ដំឡើងកំណែថ្មីបំផុត និងផ្ទៀងផ្ទាត់ដោយ SHA-256។' },
    ],
    flow: [
      { label: 'រៀបចំផែនការ', title: 'ពិពណ៌នាកិច្ចការ', body: 'វាយអ្វីដែលអ្នកចង់បានជាភាសាធម្មតា។ RayuCode អានឯកសារពាក់ព័ន្ធ និងស្នើផែនការ មុនពេលប៉ះអ្វីៗ។', lines: ['› Add rate limiting to /api/login', 'read 6 files · plan ready', '1 limiter middleware  2 route guard  3 tests'] },
      { label: 'អនុវត្ត', title: 'ពិនិត្យរាល់ការផ្លាស់ប្តូរ', body: 'ការកែ និងពាក្យបញ្ជានីមួយៗគឺជាការហៅឧបករណ៍ដែលមើលឃើញ។ អនុម័ត កែ ឬបង្វែរភ្នាក់ងារពេលវាធ្វើតាមផែនការ។', lines: ['edit app/api/login/route.ts  +14 −2', 'edit lib/rate-limit.ts  +38', 'run: npm test'] },
      { label: 'ផ្ទៀងផ្ទាត់', title: 'បញ្ជូន diff ដែលបានពិនិត្យ', body: 'RayuCode ដំណើរការតេស្ត និង type check របស់អ្នក រួចរាយការណ៍អ្វីដែលបានផ្លាស់ប្តូរ និងអ្វីដែលនៅត្រូវការយកចិត្តទុកដាក់។', lines: ['✓ 42 tests passed', '✓ tsc --noEmit', '3 files changed  +54 −2'] },
    ],
    bMasthead: 'លេខ ២៦ · ភ្នាក់ងារសរសេរកូដ Terminal',
    bTitle: 'មើលវារៀបចំផែនការ។ អនុម័តការកែនីមួយៗ។ អាន diff។',
    bStandfirst: 'RayuCode គឺជាភ្នាក់ងារសរសេរកូដដើម្បី Terminal ដែលរៀបចំផែនការដោយបើកចំហ កែប្រែដោយការអនុម័តរបស់អ្នក និងផ្ទៀងផ្ទាត់ការងារខ្លួនឯង។ លេខនេះនាំអ្នកកាត់តាមវគ្គមួយ ពីដើមដល់ចប់។',
    bContents: 'ក្នុងលេខនេះ',
    bContentsItems: ['តាមដានវគ្គមួយ', 'អានការចាប់ផ្តើម', 'ពិនិត្យការប្រើប្រាស់ឧទាហរណ៍'],
    bColophon: 'macOS និង Linux · ពាក្យបញ្ជាមួយ · គ្មាន Node.js',
    bChapterKicker: 'ជំពូកទី ១ — វគ្គមួយ ចលនាបី',
    bStart: 'ចាប់ផ្តើមដោយពាក្យបញ្ជាមួយ។',
    bDocsKicker: 'ជំពូកទី ២ — ការចាប់ផ្តើម',
    bDocsMargin: 'binary Rust ឯករាជ្យ · macOS, Linux, Windows',
    bDashKicker: 'បញ្ជីគណនី — គណនីឧទាហរណ៍',
    bDashTitle: 'ការប្រើប្រាស់',
    bDashModels: 'ចំណែកតាមម៉ូដែល',
    cKicker: 'RayuCode · ភ្នាក់ងារសរសេរកូដ Terminal',
    cTitle: 'រាល់កិច្ចការ បន្សល់ផ្លូវដែលអ្នកអានបាន។',
    cLead: 'RayuCode រៀបចំផែនការ កែប្រែ និងផ្ទៀងផ្ទាត់ក្នុង Terminal របស់អ្នក — បំភ្លឺរាល់ជំហានពេលវាធ្វើការ។',
    cInstallLabel: 'ដំឡើង · macOS និង Linux (bash)',
    cFlowLabel: 'តាមដានផ្លូវ',
    cAlt: 'ផ្លូវពន្លឺសាខាបង្កើតជាក្បាលកញ្ជ្រោងជ្រុង ជាមួយចំណុចការងារ',
    cTrailHint: 'ជ្រើសចំណុច ឬជំហានមួយ ដើម្បីមើលអ្វីដែលកើតឡើង។',
    cDocsKicker: 'ការចាប់ផ្តើម',
    cDocsNote: 'ចំណតបី៖ ដំឡើង → វគ្គដំបូង → ធ្វើបច្ចុប្បន្នភាព។',
    cDocsNext: 'ចំណតបន្ទាប់ — ផ្ទាំងគ្រប់គ្រងឧទាហរណ៍',
    cDashKicker: 'គណនីឧទាហរណ៍',
    cDashNote: 'ផ្លូវពន្លឺលើរយៈពេលដែលបានជ្រើស — ទិន្នន័យសាកល្បង។',
  },
};

function CopyCmd({ value, t }) {
  const [state, setState] = useState('idle');
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      const prev = document.activeElement;
      const ta = document.createElement('textarea');
      try {
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy') === true;
      } catch {
        ok = false;
      } finally {
        ta.remove();
        if (prev instanceof HTMLElement && document.contains(prev)) prev.focus({ preventScroll: true });
      }
    }
    setState(ok ? 'copied' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), ok ? 1800 : 8000);
  };
  const label = state === 'copied' ? t.copied : state === 'failed' ? t.copyFailed : t.copy;
  return (
    <div className="rds-cmd" data-state={state}>
      <div className="rds-cmd-row">
        <code>{value}</code>
        <button type="button" className="rds-copy" onClick={copy} aria-label={`${label}: ${value}`}>
          {state === 'copied' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          <span>{label}</span>
        </button>
      </div>
      {state === 'failed' && <p className="rds-copyfail" role="alert">{t.copyFail}</p>}
      <span className="rds-sr" role="status">{state === 'copied' ? t.copied : ''}</span>
    </div>
  );
}

function TopNav({ t, surface, onSurface }) {
  return (
    <header className="rds-nav">
      <button type="button" className="rds-brand" onClick={() => onSurface?.('home')} aria-label={t.brandHome}>
        <Image src="/brand/Fox.svg" alt="" width={26} height={26} className="rds-brand-mark" />
        <span className="rds-brand-name">RayuCode</span>
      </button>
      <nav className="rds-navlinks" aria-label={t.navLabel}>
        {['home', 'docs', 'dashboard'].map((k) => (
          <button key={k} type="button" className="rds-navlink" aria-current={surface === k ? 'page' : undefined} onClick={() => onSurface?.(k)}>
            {t.nav[k]}
          </button>
        ))}
      </nav>
    </header>
  );
}

function RangeTabs({ t, range, setRange }) {
  return (
    <div className="rds-ranges" role="group" aria-label={t.rangeLabel}>
      {RANGE_KEYS.map((k, i) => (
        <button key={k} type="button" className="rds-range" aria-pressed={range === k} onClick={() => setRange(k)}>
          {t.ranges[i]}
        </button>
      ))}
    </div>
  );
}

function rangeLabels(t, range) {
  const n = USAGE[range].series.length;
  if (range === '7d') return t.dayLabels;
  const days = range === '30d' ? 30 : 90;
  return Array.from({ length: n }, (_, i) => String(Math.floor((i * days) / n) + 1));
}

function ChartTable({ t, range }) {
  const rows = rangeLabels(t, range).map((label, i) => ({
    label: range === '7d' ? label : `${t.dayWord} ${label}`,
    value: USAGE[range].series[i],
  }));
  return (
    <details className="rds-data">
      <summary>{t.viewData}</summary>
      <div className="rds-data-wrap" tabIndex={0} role="region" aria-label={`${t.metrics.requests} — ${t.ranges[RANGE_KEYS.indexOf(range)]}`}>
        <table>
          <caption>{`${t.metrics.requests} — ${t.ranges[RANGE_KEYS.indexOf(range)]}. ${t.chartNote}`}</caption>
          <thead>
            <tr><th scope="col">{t.chartPoint}</th><th scope="col">{t.metrics.requests}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}><th scope="row">{r.label}</th><td>{r.value}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function XAxis({ labels, positions, className }) {
  return (
    <div className={className} aria-hidden="true">
      {labels.map((l, i) => (
        <span key={`${l}-${i}`} style={{ left: `${positions[i]}%` }}>{l}</span>
      ))}
    </div>
  );
}

function MetricRow({ t, range }) {
  const s = USAGE[range];
  return (
    <dl className="rds-metrics">
      <div><dt>{t.metrics.requests}</dt><dd>{s.requests.toLocaleString('en-US')}</dd></div>
      <div><dt>{t.metrics.tokens}</dt><dd>{s.tokens}</dd></div>
      <div><dt>{t.metrics.sessions}</dt><dd>{s.sessions}</dd></div>
    </dl>
  );
}

function ModelRows({ t }) {
  return (
    <ul className="rds-models">
      {MODEL_SHARE.map((m) => (
        <li key={m.name}>
          <span className="rds-modelname">{m.name}</span>
          <span className="rds-modelbar" aria-hidden="true"><i style={{ width: `${m.pct}%` }} /></span>
          <span className="rds-modelpct">{m.pct}%</span>
        </li>
      ))}
    </ul>
  );
}

function SessionList({ t }) {
  return (
    <ul className="rds-sessions">
      {SESSION_ROWS.map((r) => (
        <li key={r.id}>
          <span className="rds-session-task">{t.sessionTasks[r.key]}</span>
          <span className="rds-session-meta">{r.id} · {r.duration}</span>
          <span className="rds-session-req">{r.requests}</span>
        </li>
      ))}
    </ul>
  );
}

/* ── Direction A · Precision Minimal ─────────────────────────────── */

function ABars({ t, range }) {
  const s = USAGE[range];
  const max = Math.max(...s.series);
  const n = s.series.length;
  const step = 372 / n;
  const labels = rangeLabels(t, range);
  const positions = labels.map((_, i) => ((24 + i * step + step * 0.28) / 420) * 100);
  return (
    <div className="rds-a-plot">
      <svg className="rds-a-svg" viewBox="0 0 420 118" role="img" aria-label={`${t.metrics.requests} — ${t.ranges[RANGE_KEYS.indexOf(range)]}: ${s.requests}`}>
        <line x1="20" y1="100" x2="410" y2="100" className="rds-a-axis" />
        {s.series.map((v, i) => {
          const h = Math.max(4, (v / max) * 74);
          const x = 24 + i * step;
          const w = step * 0.56;
          return (
            <g key={i}>
              <rect x={x} y={100 - h} width={w} height={h} rx="2" className="rds-a-bar" />
              {n <= 10 && <text x={x + w / 2} y={94 - h} textAnchor="middle" className="rds-a-val">{v}</text>}
            </g>
          );
        })}
      </svg>
      <XAxis labels={labels} positions={positions} className="rds-a-xaxis" />
    </div>
  );
}

function DirA({ t, surface, lang, onSurface, step, setStep, range, setRange }) {
  if (surface === 'docs') {
    const active = t.steps[step] ?? t.steps[0];
    return (
      <div className="rds-a">
        <TopNav t={t} surface={surface} onSurface={onSurface} />
        <main className="rds-a-docs">
          <aside className="rds-a-side" aria-label={t.docsIndex}>
            <p className="rds-kicker">{t.docsIndex}</p>
            <ol>
              {t.steps.map((s, i) => (
                <li key={s.key}>
                  <button type="button" className="rds-a-sidebtn" aria-current={step === i ? 'step' : undefined} onClick={() => setStep(i)}>
                    <span>0{i + 1}</span>{s.label}
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" className="rds-a-sidelink" onClick={() => onSurface?.('dashboard')}>
              {t.nav.dashboard} <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </aside>
          <article className="rds-a-article">
            <p className="rds-kicker"><BookOpen size={14} aria-hidden="true" /> {t.nav.docs} / 0{step + 1}</p>
            <h1 className="rds-a-docstitle">{t.docsTitle}</h1>
            <p className="rds-a-lead">{t.docsLead}</p>
            <section className="rds-a-step">
              <p className="rds-stepmeta">{t.stepWord} {step + 1} {t.ofWord} {t.steps.length} · {active.label}</p>
              <h2><span className="rds-a-stepnum">0{step + 1}</span>{active.title}</h2>
              <p>{active.body}</p>
              <CopyCmd key={active.cmd} value={active.cmd} t={t} />
              <span className="rds-sr" role="status">{t.stepWord} {step + 1} {t.ofWord} {t.steps.length}: {active.title}</span>
            </section>
            <div className="rds-a-next">
              {step < t.steps.length - 1 ? (
                <>
                  <button type="button" className="rds-btn rds-btn-primary" onClick={() => setStep(step + 1)}>
                    {t.steps[step + 1].label} <ChevronRight size={16} aria-hidden="true" />
                  </button>
                  <button type="button" className="rds-btn rds-btn-ghost" onClick={() => onSurface?.('dashboard')}>
                    {t.ctaDash} <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </>
              ) : (
                <button type="button" className="rds-btn rds-btn-primary" onClick={() => onSurface?.('dashboard')}>
                  {t.docsContinue} <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </article>
          <aside className="rds-a-toc" aria-label={t.docsOnPage}>
            <p className="rds-kicker">{t.docsOnPage}</p>
            {t.steps.map((s, i) => (
              <button key={s.key} type="button" className="rds-a-tocbtn" aria-current={step === i ? 'true' : undefined} onClick={() => setStep(i)}>
                {s.title}
              </button>
            ))}
            <p className="rds-a-note">{t.docsNote}</p>
          </aside>
        </main>
      </div>
    );
  }

  if (surface === 'dashboard') {
    return (
      <div className="rds-a">
        <TopNav t={t} surface={surface} onSurface={onSurface} />
        <main className="rds-a-dash">
          <header className="rds-a-dhead">
            <div>
              <p className="rds-kicker"><BarChart3 size={14} aria-hidden="true" /> {t.dashKicker}</p>
              <h1 className="rds-a-dashtitle">{t.dashTitle}</h1>
              <p className="rds-a-account">{t.dashAccount}</p>
            </div>
            <div className="rds-a-dtools">
              <span className="rds-tag">{t.synthetic}</span>
              <RangeTabs t={t} range={range} setRange={setRange} />
            </div>
          </header>
          <MetricRow t={t} range={range} />
          <section className="rds-a-chart" aria-label={`${t.metrics.requests} — ${t.ranges[RANGE_KEYS.indexOf(range)]}`}>
            <ABars t={t} range={range} />
            <ChartTable t={t} range={range} />
          </section>
          <div className="rds-a-dcols">
            <section>
              <h2 className="rds-a-coltitle">{t.dashModels}</h2>
              <ModelRows t={t} />
            </section>
            <section>
              <h2 className="rds-a-coltitle">{t.dashRecent}</h2>
              <SessionList t={t} />
            </section>
          </div>
          <footer className="rds-a-dfoot">
            <p>{t.dashFootnote}</p>
            <button type="button" className="rds-a-sidelink" onClick={() => onSurface?.('docs')}>
              {t.dashDocs} <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </footer>
        </main>
      </div>
    );
  }

  const flow = t.flow[step] ?? t.flow[0];
  return (
    <div className="rds-a">
      <TopNav t={t} surface={surface} onSurface={onSurface} />
      <main className="rds-a-home">
        <section className="rds-a-hero">
          <p className="rds-kicker rds-a-kicker"><Terminal size={14} aria-hidden="true" /> {t.aKicker}</p>
          <h1 className="rds-a-title">{t.aTitle}</h1>
          <p className="rds-a-lead">{t.aLead}</p>
          <CopyCmd value={INSTALL} t={t} />
          <div className="rds-a-cta">
            <button type="button" className="rds-btn rds-btn-primary" onClick={() => onSurface?.('docs')}>
              {t.ctaDocs} <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className="rds-btn rds-btn-ghost" onClick={() => onSurface?.('dashboard')}>
              {t.ctaDash} <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </div>
          <ul className="rds-a-facts">
            {t.aFacts.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </section>
        <section className="rds-a-work" aria-label={t.aFlowLabel}>
          <div className="rds-a-tabs" role="group" aria-label={t.aFlowLabel}>
            {t.flow.map((f, i) => (
              <button key={f.label} type="button" aria-pressed={step === i} className="rds-a-tab" onClick={() => setStep(i)}>
                <span className="rds-a-tabnum">0{i + 1}</span>{f.label}
              </button>
            ))}
          </div>
          <div className="rds-a-term">
            <div className="rds-a-termbar" aria-hidden="true">
              <span /><span /><span /><em>rayu — zsh</em>
            </div>
            <div className="rds-a-termbody" key={step}>
              <h2 className="rds-a-termtitle">{flow.title}</h2>
              <p className="rds-a-termp">{flow.body}</p>
              <pre className="rds-a-lines">{flow.lines.map((l) => <span key={l}>{l}</span>)}</pre>
              <p className="rds-note-line">{t.flowNote}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/* ── Direction B · Product Editorial ─────────────────────────────── */

function BBars({ t, range, lang }) {
  const s = USAGE[range];
  const max = Math.max(...s.series);
  const labels = rangeLabels(t, range);
  const sparse = s.series.length > 10 || (lang === 'km' && range === '7d');
  return (
    <div className="rds-b-bars" role="img" aria-label={`${t.metrics.requests} — ${t.ranges[RANGE_KEYS.indexOf(range)]}: ${s.requests}`}>
      {s.series.map((v, i) => (
        <div className="rds-b-barcol" key={i}>
          <span className="rds-b-barval">{s.series.length <= 10 || i % 2 === 0 ? v : ''}</span>
          <span className="rds-b-bartrack"><span className="rds-b-bar" style={{ height: `${Math.max(8, Math.round((v / max) * 100))}%` }} /></span>
          <span className="rds-b-barlab">{!sparse || i % 2 === 0 ? labels[i] : ''}</span>
        </div>
      ))}
    </div>
  );
}

function DirB({ t, surface, onSurface, step, setStep, range, setRange, lang }) {
  const chapterRef = useRef(null);
  const goChapter = () => {
    const el = chapterRef.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  };
  if (surface === 'docs') {
    const active = t.steps[step] ?? t.steps[0];
    return (
      <div className="rds-b">
        <TopNav t={t} surface={surface} onSurface={onSurface} />
        <main className="rds-b-docs">
          <header className="rds-b-docshead">
            <p className="rds-kicker">{t.bDocsKicker}</p>
            <h1 className="rds-b-docstitle">{t.docsTitle}</h1>
            <p className="rds-b-docslead">{t.docsLead}</p>
          </header>
          <div className="rds-b-docsspread">
            <ol className="rds-b-stepnums" aria-label={t.docsIndex}>
              {t.steps.map((s, i) => (
                <li key={s.key}>
                  <button type="button" className="rds-b-stepnum" aria-current={step === i ? 'step' : undefined} onClick={() => setStep(i)}>
                    <span className="rds-b-stepn">0{i + 1}</span><span>{s.label}</span>
                  </button>
                </li>
              ))}
            </ol>
            <article className="rds-b-docsarticle" key={step}>
              <p className="rds-stepmeta">{t.stepWord} {step + 1} {t.ofWord} {t.steps.length} · {active.label}</p>
              <h2>{active.title}</h2>
              <p className="rds-b-dropp">{active.body}</p>
              <CopyCmd value={active.cmd} t={t} />
              <span className="rds-sr" role="status">{t.stepWord} {step + 1} {t.ofWord} {t.steps.length}: {active.title}</span>
              <div className="rds-b-docsnext">
                {step < t.steps.length - 1 ? (
                  <button type="button" className="rds-btn rds-btn-primary" onClick={() => setStep(step + 1)}>
                    {t.steps[step + 1].label} <ArrowRight size={16} aria-hidden="true" />
                  </button>
                ) : (
                  <button type="button" className="rds-btn rds-btn-primary" onClick={() => onSurface?.('dashboard')}>
                    {t.docsContinue} <ArrowRight size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
            <aside className="rds-b-margin">
              <p>{t.bDocsMargin}</p>
              <button type="button" className="rds-b-turn" onClick={() => onSurface?.('dashboard')}>
                {t.nav.dashboard} <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </aside>
          </div>
        </main>
      </div>
    );
  }

  if (surface === 'dashboard') {
    const s = USAGE[range];
    return (
      <div className="rds-b">
        <TopNav t={t} surface={surface} onSurface={onSurface} />
        <main className="rds-b-dash">
          <header className="rds-b-dashhead">
            <div>
              <p className="rds-kicker">{t.bDashKicker}</p>
              <h1 className="rds-b-dashtitle">{t.bDashTitle}</h1>
            </div>
            <div className="rds-b-dashtools">
              <span className="rds-tag">{t.synthetic}</span>
              <RangeTabs t={t} range={range} setRange={setRange} />
            </div>
          </header>
          <section className="rds-b-ledger" aria-label={`${t.metrics.requests} — ${t.ranges[RANGE_KEYS.indexOf(range)]}`}>
            <div className="rds-b-figurewrap">
              <p className="rds-kicker">{t.metrics.requests}</p>
              <p className="rds-b-figure">{s.requests.toLocaleString('en-US')}</p>
              <p className="rds-b-caption">{t.ranges[RANGE_KEYS.indexOf(range)]}</p>
            </div>
            <BBars t={t} range={range} lang={lang} />
            <ChartTable t={t} range={range} />
          </section>
          <div className="rds-b-dcols">
            <section className="rds-b-statcol">
              <div><p className="rds-kicker">{t.metrics.tokens}</p><p className="rds-b-stat">{s.tokens}</p></div>
              <div><p className="rds-kicker">{t.metrics.sessions}</p><p className="rds-b-stat">{s.sessions}</p></div>
            </section>
            <section>
              <h2 className="rds-b-coltitle">{t.bDashModels}</h2>
              <ModelRows t={t} />
            </section>
          </div>
          <div className="rds-b-recent">
            <h2 className="rds-b-coltitle">{t.dashRecent}</h2>
            <SessionList t={t} />
          </div>
          <footer className="rds-b-dfoot">
            <p>{t.dashFootnote}</p>
            <button type="button" className="rds-b-turn" onClick={() => onSurface?.('docs')}>
              {t.dashDocs} <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </footer>
        </main>
      </div>
    );
  }

  const flow = t.flow[step] ?? t.flow[0];
  return (
    <div className="rds-b">
      <TopNav t={t} surface={surface} onSurface={onSurface} />
      <main className="rds-b-home">
        <p className="rds-kicker rds-b-masthead">{t.bMasthead}</p>
        <div className="rds-b-cover">
          <h1 className="rds-b-title">{t.bTitle}</h1>
          <div className="rds-b-side">
            <p className="rds-b-standfirst">{t.bStandfirst}</p>
            <div className="rds-b-colophon">
              <p className="rds-kicker">{t.bColophon}</p>
              <CopyCmd value={INSTALL} t={t} />
            </div>
            <ol className="rds-b-contents" aria-label={t.bContents}>
              <li><button type="button" className="rds-b-contentitem" onClick={goChapter}><span>01</span>{t.bContentsItems[0]}<ArrowRight size={14} aria-hidden="true" /></button></li>
              <li><button type="button" className="rds-b-contentitem" onClick={() => onSurface?.('docs')}><span>02</span>{t.bContentsItems[1]}<ArrowUpRight size={14} aria-hidden="true" /></button></li>
              <li><button type="button" className="rds-b-contentitem" onClick={() => onSurface?.('dashboard')}><span>03</span>{t.bContentsItems[2]}<ArrowUpRight size={14} aria-hidden="true" /></button></li>
            </ol>
          </div>
        </div>
        <section className="rds-b-chapter" id="rds-b-chapter" ref={chapterRef} tabIndex={-1} aria-label={t.aFlowLabel}>
          <p className="rds-kicker">{t.bChapterKicker}</p>
          <div className="rds-b-spread">
            <div className="rds-b-numerals" role="group" aria-label={t.aFlowLabel}>
              {t.flow.map((f, i) => (
                <button key={f.label} type="button" aria-pressed={step === i} className="rds-b-numeral" onClick={() => setStep(i)}>
                  <span className="rds-b-bignum">0{i + 1}</span><span className="rds-b-numlabel">{f.label}</span>
                </button>
              ))}
            </div>
            <div className="rds-b-excerpt" key={step}>
              <h2>{flow.title}</h2>
              <p>{flow.body}</p>
              <pre className="rds-b-lines">{flow.lines.map((l) => <span key={l}>{l}</span>)}</pre>
              <p className="rds-note-line">{t.flowNote}</p>
              <button type="button" className="rds-b-turn" onClick={() => setStep((step + 1) % 3)}>
                {t.flow[(step + 1) % 3].label} <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
        <footer className="rds-b-fin">
          <h2 className="rds-b-fintitle">{t.bStart}</h2>
          <CopyCmd value={INSTALL} t={t} />
          <div className="rds-b-fincta">
            <button type="button" className="rds-btn rds-btn-primary" onClick={() => onSurface?.('docs')}>{t.ctaDocs} <ArrowRight size={16} aria-hidden="true" /></button>
            <button type="button" className="rds-btn rds-btn-ghost" onClick={() => onSurface?.('dashboard')}>{t.ctaDash}</button>
          </div>
        </footer>
      </main>
    </div>
  );
}

/* ── Direction C · RayuCode Native ───────────────────────────────── */

const FOX_TRAILS = [
  'M120 44 L236 128 L216 206',
  'M520 44 L404 128 L424 206',
  'M216 206 L128 300 L214 352 L320 486',
  'M424 206 L512 300 L426 352 L320 486',
  'M216 206 L268 250 L320 224',
  'M424 206 L372 250 L320 224',
  'M320 224 L320 486',
  'M128 300 L252 322 L320 434',
  'M512 300 L388 322 L320 434',
];
const FOX_NODES = [[320, 224], [214, 352], [426, 352]];
const FOX_DOTS = [[236, 128], [404, 128], [320, 486]];
const FOX_ACTIVE = [[4, 5, 6], [2, 7], [3, 8]];

function FoxArt({ uid, t, step = 0, setStep, compact = false, flow = [] }) {
  const g = `g${uid}`;
  const f = `f${uid}`;
  const a = `a${uid}`;
  const act = FOX_ACTIVE[step] ?? [];
  return (
    <svg className={`rds-c-fox${compact ? ' is-compact' : ''}`} viewBox={compact ? '96 28 448 480' : '40 0 560 520'} role={compact ? 'img' : 'group'} aria-label={compact ? t.cAlt : t.cFlowLabel}>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="rds-stop-1" /><stop offset="0.55" className="rds-stop-2" /><stop offset="1" className="rds-stop-3" />
        </linearGradient>
        <filter id={f} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="7" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <radialGradient id={a} cx="0.5" cy="0.42" r="0.6">
          <stop offset="0" className="rds-core-1" /><stop offset="1" className="rds-core-0" />
        </radialGradient>
      </defs>
      {!compact && <circle cx="320" cy="250" r="236" fill={`url(#${a})`} />}
      {!compact && (
        <g filter={`url(#${f})`} className="rds-c-glow" aria-hidden="true">
          {FOX_TRAILS.map((d, i) => (
            <path key={i} d={d} stroke={`url(#${g})`} className={`rds-c-trail${act.includes(i) ? ' is-active' : ''}`} />
          ))}
        </g>
      )}
      <g className="rds-c-crisp" aria-hidden="true">
        {FOX_TRAILS.map((d, i) => (
          <path key={i} d={d} stroke={`url(#${g})`} className={`rds-c-trail${!compact && act.includes(i) ? ' is-active' : ''}`} />
        ))}
        <path d="M238 292 L286 308 L262 316 Z" fill={`url(#${g})`} className="rds-c-eye" />
        <path d="M402 292 L354 308 L378 316 Z" fill={`url(#${g})`} className="rds-c-eye" />
      </g>
      {!compact && FOX_DOTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" className="rds-c-mid" aria-hidden="true" />)}
      {!compact && FOX_NODES.map(([x, y], i) => (
        <g
          key={i}
          className={`rds-c-node${step === i ? ' is-active' : ''}`}
          role="button"
          tabIndex={0}
          aria-label={flow[i]?.label}
          aria-pressed={step === i}
          onClick={() => setStep?.(i)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setStep?.(i);
            }
          }}
        >
          <circle cx={x} cy={y} r="28" className="rds-c-nodehit" />
          <circle cx={x} cy={y} r="11" className="rds-c-nodering" />
          <circle cx={x} cy={y} r="4.5" className="rds-c-nodedot" />
          <title>{flow[i]?.label}</title>
        </g>
      ))}
    </svg>
  );
}

function CChart({ t, range, uid }) {
  const s = USAGE[range];
  const max = Math.max(...s.series);
  const min = Math.min(...s.series);
  const n = s.series.length;
  const stepX = 368 / (n - 1);
  const pts = s.series.map((v, i) => [26 + i * stepX, 106 - (v / max) * 78]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const labels = rangeLabels(t, range);
  const positions = labels.map((_, i) => ((26 + i * stepX) / 420) * 100);
  return (
    <div className="rds-c-plot">
      <svg className="rds-c-chart" viewBox="0 0 420 122" role="img" aria-label={`${t.metrics.requests}: ${s.requests} — ${t.ranges[RANGE_KEYS.indexOf(range)]}`}>
        <defs>
          <linearGradient id={`l${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" className="rds-stop-1" /><stop offset="1" className="rds-stop-3" />
          </linearGradient>
          <linearGradient id={`v${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="rds-stop-2" stopOpacity="0.4" /><stop offset="1" className="rds-stop-2" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="26" y1="112" x2="394" y2="112" className="rds-c-axis" />
        <path d={`${line} L394 112 L26 112 Z`} fill={`url(#v${uid})`} className="rds-c-area" />
        <path d={line} fill="none" stroke={`url(#l${uid})`} className="rds-c-line" />
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === n - 1 ? 5 : 2.6} className={`rds-c-point${i === n - 1 ? ' is-last' : ''}`} />
        ))}
        <circle cx={last[0]} cy={last[1]} r="12" className="rds-c-orb" aria-hidden="true" />
      </svg>
      <XAxis labels={labels} positions={positions} className="rds-c-xaxis" />
      <p className="rds-c-readout">
        <span>{t.chartPerPeriod}: {t.chartHigh} <strong>{max}</strong></span>
        <span>{t.chartLow} <strong>{min}</strong></span>
        <span>{t.chartLatest} <strong>{s.series[n - 1]}</strong></span>
        <span>{t.chartNote}</span>
      </p>
    </div>
  );
}

function DirC({ t, surface, onSurface, step, setStep, range, setRange, uid }) {
  if (surface === 'docs') {
    const active = t.steps[step] ?? t.steps[0];
    return (
      <div className="rds-c">
        <TopNav t={t} surface={surface} onSurface={onSurface} />
        <main className="rds-c-docs">
          <aside className="rds-c-rail" aria-label={t.docsIndex}>
            <p className="rds-c-kicker">{t.cDocsKicker}</p>
            <ol>
              {t.steps.map((s, i) => (
                <li key={s.key}>
                  <button type="button" className="rds-c-stop" aria-current={step === i ? 'step' : undefined} onClick={() => setStep(i)}>
                    <span className="rds-c-stopdot" aria-hidden="true" /><span className="rds-c-stopnum">0{i + 1}</span><span className="rds-c-stoplabel">{s.label}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className="rds-c-railnote">{t.cDocsNote}</p>
          </aside>
          <article className="rds-c-doc" key={step}>
            <p className="rds-c-kicker">{t.docsTitle}</p>
            <p className="rds-stepmeta">{t.stepWord} {step + 1} {t.ofWord} {t.steps.length} · {active.label}</p>
            <h1 className="rds-c-docstitle">{active.title}</h1>
            <p className="rds-c-doclead">{t.docsLead}</p>
            <p className="rds-c-docbody">{active.body}</p>
            <CopyCmd value={active.cmd} t={t} />
            <span className="rds-sr" role="status">{t.stepWord} {step + 1} {t.ofWord} {t.steps.length}: {active.title}</span>
            <div className="rds-c-docnav">
              {step > 0 && (
                <button type="button" className="rds-btn rds-btn-ghost" onClick={() => setStep(step - 1)}>
                  <ArrowLeft size={16} aria-hidden="true" /> {t.prevStep}
                </button>
              )}
              {step < t.steps.length - 1 ? (
                <button type="button" className="rds-btn rds-btn-primary" onClick={() => setStep(step + 1)}>
                  {t.steps[step + 1].label} <ChevronRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <button type="button" className="rds-btn rds-btn-primary" onClick={() => onSurface?.('dashboard')}>
                  {t.cDocsNext} <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </article>
        </main>
      </div>
    );
  }

  if (surface === 'dashboard') {
    return (
      <div className="rds-c">
        <TopNav t={t} surface={surface} onSurface={onSurface} />
        <main className="rds-c-dash">
          <header className="rds-c-dhead">
            <div>
              <p className="rds-c-kicker">{t.cDashKicker}</p>
              <h1 className="rds-c-dtitle">{t.dashTitle}</h1>
            </div>
            <FoxArt uid={`${uid}e`} t={t} compact />
          </header>
          <div className="rds-c-dtools">
            <span className="rds-tag">{t.synthetic}</span>
            <RangeTabs t={t} range={range} setRange={setRange} />
          </div>
          <MetricRow t={t} range={range} />
          <section className="rds-c-panel" aria-label={`${t.metrics.requests} — ${t.ranges[RANGE_KEYS.indexOf(range)]}`}>
            <CChart t={t} range={range} uid={uid} />
            <p className="rds-c-panelnote">{t.cDashNote}</p>
            <ChartTable t={t} range={range} />
          </section>
          <div className="rds-c-dcols">
            <section>
              <h2 className="rds-c-coltitle">{t.dashModels}</h2>
              <ModelRows t={t} />
            </section>
            <section>
              <h2 className="rds-c-coltitle">{t.dashRecent}</h2>
              <SessionList t={t} />
            </section>
          </div>
          <footer className="rds-c-dfoot">
            <p>{t.dashFootnote}</p>
            <button type="button" className="rds-c-link" onClick={() => onSurface?.('docs')}>
              {t.dashDocs} <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </footer>
        </main>
      </div>
    );
  }

  const flow = t.flow[step] ?? t.flow[0];
  return (
    <div className="rds-c">
      <TopNav t={t} surface={surface} onSurface={onSurface} />
      <main className="rds-c-home">
        <section className="rds-c-hero">
          <div className="rds-c-copy">
            <p className="rds-c-kicker">{t.cKicker}</p>
            <h1 className="rds-c-title">{t.cTitle}</h1>
            <p className="rds-c-lead">{t.cLead}</p>
            <div className="rds-c-install">
              <p className="rds-c-installlabel">{t.cInstallLabel}</p>
              <CopyCmd value={INSTALL} t={t} />
            </div>
            <div className="rds-c-cta">
              <button type="button" className="rds-btn rds-btn-primary" onClick={() => onSurface?.('docs')}>
                {t.ctaDocs} <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button type="button" className="rds-btn rds-btn-ghost" onClick={() => onSurface?.('dashboard')}>
                {t.ctaDash} <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="rds-c-art">
            <FoxArt uid={uid} t={t} step={step} setStep={setStep} flow={t.flow} />
            <div className="rds-c-caption">
              <div className="rds-c-steps" role="group" aria-label={t.cFlowLabel}>
                {t.flow.map((f, i) => (
                  <button key={f.label} type="button" className="rds-c-pill" aria-pressed={step === i} onClick={() => setStep(i)}>{f.label}</button>
                ))}
              </div>
              <p className="rds-c-hint">{t.cTrailHint}</p>
              <div className="rds-c-stepcopy" key={step}>
                <h2>{flow.title}</h2>
                <p>{flow.body}</p>
                <pre className="rds-c-lines">{flow.lines.map((l) => <span key={l}>{l}</span>)}</pre>
                <p className="rds-note-line">{t.flowNote}</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function Concept({ direction = 'c', surface = 'home', lang = 'en', theme = 'dark', onSurface }) {
  const t = COPY[lang] ?? COPY.en;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [step, setStep] = useState(0);
  const [range, setRange] = useState('7d');
  const shared = { t, surface, lang, onSurface, step: Math.min(step, 2), setStep, range, setRange, uid };
  return (
    <div className="rds-root" data-direction={direction} data-surface={surface} data-theme={theme} lang={lang}>
      {direction === 'a' && <DirA {...shared} />}
      {direction === 'b' && <DirB {...shared} />}
      {direction === 'c' && <DirC {...shared} />}
    </div>
  );
}
