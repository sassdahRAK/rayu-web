'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  CircleAlert,
  CircleCheck,
  CircleX,
  Copy,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import Foundations from './Foundations';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_KEYS = ['member', 'admin', 'viewer'];
const STATE_KEYS = ['default', 'hover', 'active', 'focus', 'disabled', 'loading'];
const SIZE_STEPS = [
  { tone: 'a', key: 'A', name: 'Compact', px: 40 },
  { tone: 'b', key: 'B', name: 'Balanced', px: 44 },
  { tone: 'c', key: 'C', name: 'Spacious', px: 48 },
];
const TABS = ['overview', 'usage', 'keys'];
const TABLE_COLS = ['name', 'plan', 'status'];
const PLAN_RANK = { starter: 0, pro: 1, team: 2 };
const STATUS_RANK = { active: 0, pending: 1, revoked: 2 };
const STATUS_TONE = { active: 'ok', pending: 'warn', revoked: 'danger' };
const USAGE = {
  d7: { now: 3240, max: 6000, pct: 54, num: '3,240', den: '6,000', bars: [32, 48, 40, 61, 52, 70, 86] },
  d30: { now: 12480, max: 25000, pct: 50, num: '12,480', den: '25,000', bars: [36, 44, 40, 63, 57, 72, 80] },
};

const COPY = {
  en: {
    buttons: {
      title: 'Buttons',
      lede: 'Actions carry weight by level: one filled primary, quiet secondaries and a destructive option that names what it removes.',
      variants: 'Variants',
      variantsHint: 'Press any enabled button — the result lands in the console line below.',
      save: 'Save changes',
      saving: 'Saving…',
      preview: 'Preview',
      duplicate: 'Duplicate',
      revoke: 'Revoke key',
      copy: 'Copy key',
      autoRun: 'Auto-run',
      docs: 'Read button rules',
      idle: 'Ready — no action fired yet.',
      fired: '{x} pressed.',
      saved: 'Saved · changes are live (demo).',
      states: 'States',
      statesHint: 'Hover, press, focus and loading follow the same token steps in both themes.',
      stateCaps: ['Default', 'Hover', 'Active', 'Focus-visible', 'Disabled', 'Loading'],
      sizes: 'Sizes',
      sizesHint: 'A compact 40, B balanced 44, C spacious 48 — density follows the task, radius stays 10px.',
    },
    forms: {
      title: 'Forms',
      lede: 'A visible label, a clear control boundary and an error that says what to fix. Validation runs on blur and on submit.',
      details: 'Workspace details',
      detailsHint: 'Email field, role select and a field-level error summary.',
      emailLabel: 'Work email',
      requiredTag: 'Required',
      emailPlaceholder: 'you@company.com',
      emailHelp: 'Used for receipts, sign-in and invoice copies.',
      required: 'Enter your work email.',
      invalid: 'That email is missing a valid name or domain.',
      fixTitle: 'Fix this field before saving',
      roleLabel: 'Default role',
      roleHelp: 'Applied to new members you invite.',
      roleNames: { member: 'Member', admin: 'Admin', viewer: 'Viewer' },
      submit: 'Save details',
      reset: 'Reset',
      saved: 'Workspace details saved — no errors.',
      prefs: 'Switches',
      prefsHint: '44×24 tracks with a 44px hit area; Space or Enter toggles.',
      switchCopy: [
        { label: 'Release notifications', help: 'New models and changelog posts.' },
        { label: 'Usage digest', help: 'A weekly spend summary by email.' },
      ],
      kbdHint: 'Keyboard toggle',
    },
    cards: {
      title: 'Cards',
      lede: 'Three elevation steps — raised, surface, inset — hold grouped content on a 12px radius with quiet hairlines.',
      usage7: 'Usage · last 7 days',
      usage30: 'Usage · last 30 days',
      credits: 'credits',
      onTrack: 'On track',
      rangeLabel: 'Usage range',
      resets: 'Resets 1 Jan · 09:00 ICT',
      keysLabel: 'Active keys',
      keysUnit: 'keys',
      keys: [
        { name: 'Production', meta: 'Used 2 min ago' },
        { name: 'Staging', meta: 'Used yesterday' },
      ],
      planLabel: 'Plan',
      planName: 'Pro',
      planDesc: 'Up to 5 seats, priority routing and 30-day request logs.',
      specsLabel: 'Card specimen specifications',
      specs: ['Radius 12px', 'Padding 24px', 'Hairline 1px'],
      note: 'Raised leads, surface holds tools, inset recedes — nested radius equals outer radius minus padding.',
    },
    navigation: {
      title: 'Navigation',
      lede: 'Tabs keep place and focus in step: arrow keys move, the active tab carries a 2px azure rule, and the crumb follows.',
      tabsLabel: 'Workspace sections',
      crumbsLabel: 'Breadcrumb',
      crumbRoot: 'Workspace',
      crumbMid: 'rayucode-web',
      prev: 'Previous',
      next: 'Next',
      tabs: {
        overview: {
          label: 'Overview',
          stats: [
            ['Uptime', '99.98%'],
            ['Requests', '2.4M'],
            ['p95 latency', '312 ms'],
          ],
        },
        usage: {
          label: 'Usage',
          note: 'Tokens this billing cycle',
          tokens: '1,240,000',
          den: '/ 2,000,000 tokens · 62%',
        },
        keys: {
          label: 'API keys',
          rows: [
            { key: 'rk_live_••••7f3a', label: 'Active' },
            { key: 'rk_live_••••0b91', label: 'Read-only' },
          ],
        },
      },
    },
    tables: {
      title: 'Tables',
      lede: 'Dense rows, tabular numerals and status that pairs an icon with a word — sort a column or narrow the list.',
      panelTitle: 'Workspace members',
      panelHint: 'Search by name or email, filter by status; sort by name, plan or status.',
      search: 'Search members',
      searchLabel: 'Search members',
      filterLabel: 'Filter by status',
      all: 'All statuses',
      count: '{n} of 5 members',
      cols: { name: 'Member', plan: 'Plan', status: 'Status', seen: 'Last active' },
      planNames: { starter: 'Starter', pro: 'Pro', team: 'Team' },
      statusNames: { active: 'Active', pending: 'Pending', revoked: 'Revoked' },
      rows: [
        { id: 'sc', name: 'Sokha Chan', email: 'sokha@rayucode.com', plan: 'pro', status: 'active', seen: '2 min ago' },
        { id: 'dl', name: 'Dara Lim', email: 'dara@rayucode.com', plan: 'team', status: 'pending', seen: '1 hour ago' },
        { id: 'mk', name: 'Maly Keo', email: 'maly@rayucode.com', plan: 'starter', status: 'revoked', seen: 'Yesterday' },
        { id: 'vh', name: 'Vichea Heng', email: 'vichea@rayucode.com', plan: 'pro', status: 'active', seen: '5 hours ago' },
        { id: 'sk', name: 'Sopheak Kim', email: 'sopheak@rayucode.com', plan: 'team', status: 'active', seen: '3 days ago' },
      ],
      caption: 'Workspace members, sortable by name, plan and status',
      emptyTitle: 'No members match',
      emptyBody: 'Try a different name or clear the filters to bring everyone back.',
      clear: 'Clear filters',
    },
    dialogs: {
      title: 'Dialogs',
      lede: 'Native modal dialogs trap focus and close on Esc; outcomes land in a dismissible toast that pauses while you hover or read it.',
      overlays: 'Overlays',
      overlaysHint: 'Opened with showModal() on the browser’s own dialog element.',
      openForm: 'Create API key',
      openDanger: 'Delete API key',
      rules: [
        'Esc closes and focus returns to the trigger.',
        'A backdrop click cancels with no side effects.',
        'Destructive dialogs restate the key name and the action.',
      ],
      feedback: 'Toast',
      feedbackHint: 'Auto-dismisses after 6s · hover or focus pauses the timer.',
      toastIdle: 'No toast yet — use a trigger on the left. Demo only: nothing is sent and nothing is deleted.',
      dismiss: 'Dismiss notification',
      formEyebrow: 'New credential',
      formTitle: 'Create API key',
      formBody: 'Name the key after the service that will use it. You can revoke it at any time.',
      keyName: 'Key name',
      keyDefault: 'Production',
      cancel: 'Cancel',
      create: 'Create key',
      dangerEyebrow: 'Irreversible',
      dangerTitle: 'Delete API key?',
      dangerBody: 'Revoking rk_live_••••7f3a stops every request using it immediately. This cannot be undone.',
      confirm: 'Delete key',
      toastCreated: 'API key “Production” created.',
      toastDeleted: 'Key rk_live_••••7f3a deleted (demo).',
    },
  },
  km: {
    buttons: {
      title: 'ប៊ូតុង',
      lede: 'សកម្មភាពនីមួយៗមានកម្រិតច្បាស់លាស់៖ ប៊ូតុងចម្បងមួយ ប៊ូតុងបន្ទាប់បន្សំស្ងាត់ៗ និងជម្រើសបំផ្លាញដែលបញ្ជាក់អ្វីដែលវាលុប។',
      variants: 'ប្រភេទ',
      variantsHint: 'ចុចប៊ូតុងណាមួយដែលអាចប្រើបាន — លទ្ធផលនឹងបង្ហាញក្នុងបន្ទាត់ខាងក្រោម។',
      save: 'រក្សាទុកការផ្លាស់ប្ដូរ',
      saving: 'កំពុងរក្សាទុក…',
      preview: 'មើលជាមុន',
      duplicate: 'ចម្លង',
      revoke: 'ដកកូនសោ',
      copy: 'ចម្លងកូនសោ',
      autoRun: 'ដំណើរការស្វ័យប្រវត្តិ',
      docs: 'អានគោលការណ៍ប៊ូតុង',
      idle: 'រួចរាល់ — មិនទាន់មានសកម្មភាព។',
      fired: 'បានចុច {x}។',
      saved: 'បានរក្សាទុក · ការផ្លាស់ប្ដូរមានប្រសិទ្ធភាព (demo)។',
      states: 'ស្ថានភាព',
      statesHint: 'Hover ចុច focus និងផ្ទុក ប្រើជំហានពណ៌ដូចគ្នាក្នុងទាំងស្បែកងងឹត និងភ្លឺ។',
      stateCaps: ['Default', 'Hover', 'Active', 'Focus-visible', 'Disabled', 'Loading'],
      sizes: 'ទំហំ',
      sizesHint: 'A compact 40, B balanced 44, C spacious 48 — ដង់ស៊ីតេតាមការងារ កាំនៅ 10px។',
    },
    forms: {
      title: 'ទម្រង់បញ្ចូល',
      lede: 'ស្លាកដែលមើលឃើញ ព្រំដែនគ្រប់គ្រងច្បាស់ និងកំហុសដែលប្រាប់ពីរបៀបកែ។ ការផ្ទៀងផ្ទាត់ដំណើរការពេលចាកចេញ និងពេលបញ្ជូន។',
      details: 'ព័ត៌មានការងារ',
      detailsHint: 'ប្រអប់អ៊ីមែល ជម្រើសតួនាទី និងសេចក្ដីសង្ខេបកំហុស។',
      emailLabel: 'អ៊ីមែលការងារ',
      requiredTag: 'ចាំបាច់',
      emailPlaceholder: 'you@company.com',
      emailHelp: 'ប្រើសម្រាប់បង្កាន់ដៃ ការចូល និងច្បាប់ចម្លងវិក្កយបត្រ។',
      required: 'សូមបញ្ចូលអ៊ីមែលការងាររបស់អ្នក។',
      invalid: 'អ៊ីមែលនេះខ្វះឈ្មោះ ឬដែនត្រឹមត្រូវ។',
      fixTitle: 'សូមកែប្រអប់នេះមុនពេលរក្សាទុក',
      roleLabel: 'តួនាទីលំនាំដើម',
      roleHelp: 'អនុវត្តចំពោះសមាជិកថ្មីដែលអ្នកអញ្ជើញ។',
      roleNames: { member: 'សមាជិក', admin: 'អ្នកគ្រប់គ្រង', viewer: 'អ្នកមើល' },
      submit: 'រក្សាទុកព័ត៌មាន',
      reset: 'កំណត់ឡើងវិញ',
      saved: 'បានរក្សាទុកព័ត៌មានការងារ — គ្មានកំហុស។',
      prefs: 'កុងតាក់',
      prefsHint: 'ផ្លូវ 44×24 ជាមួយតំបន់ចុច 44px; Space ឬ Enter ដើម្បីបិទ/បើក។',
      switchCopy: [
        { label: 'ការជូនដំណឹងចេញផ្សាយ', help: 'ម៉ូដែលថ្មី និងអត្ថបទបញ្ជីផ្លាស់ប្ដូរ។' },
        { label: 'សេចក្ដីសង្ខេបការប្រើប្រាស់', help: 'សេចក្ដីសង្ខេបចំណាយប្រចាំសប្ដាហ៍តាមអ៊ីមែល។' },
      ],
      kbdHint: 'ប្ដូរដោយក្តារចុច',
    },
    cards: {
      title: 'កាត',
      lede: 'កម្រិតលើកឡើងបី — raised, surface, inset — ផ្ទុកខ្លឹមសារជាក្រុមលើកាំ 12px ជាមួយបន្ទាត់ស្តើង។',
      usage7: 'ការប្រើប្រាស់ · 7 ថ្ងៃចុងក្រោយ',
      usage30: 'ការប្រើប្រាស់ · 30 ថ្ងៃចុងក្រោយ',
      credits: 'គ្រីដិត',
      onTrack: 'នៅតាមផែនការ',
      rangeLabel: 'ជួរការប្រើប្រាស់',
      resets: 'កំណត់ឡើងវិញ 1 មករា · 09:00 ICT',
      keysLabel: 'កូនសោសកម្ម',
      keysUnit: 'កូនសោ',
      keys: [
        { name: 'Production', meta: 'ប្រើ 2 នាទីមុន' },
        { name: 'Staging', meta: 'ប្រើម្សិលមិញ' },
      ],
      planLabel: 'គម្រោង',
      planName: 'Pro',
      planDesc: 'រហូតដល់ 5 អាសនៈ ការបញ្ជូនអាទិភាព និងកំណត់ហេតុសំណើ 30 ថ្ងៃ។',
      specsLabel: 'លក្ខណៈបច្ចេកទេសកាត',
      specs: ['កាំ 12px', 'គែម 24px', 'បន្ទាត់ 1px'],
      note: 'Raised ឈានមុខ surface ផ្ទុកឧបករណ៍ inset ថយក្រោយ — កាំក្នុងស្មើកាំក្រៅដកគែម។',
    },
    navigation: {
      title: 'ការរុករក',
      lede: 'ផ្ទាំងរក្សាទីតាំង និង focus ជាមួយគ្នា៖ គ្រាប់ចុចព្រួញផ្លាស់ទី ផ្ទាំងសកម្មមានបន្ទាត់ azure 2px ហើយផ្លូវរុករកដើរតាម។',
      tabsLabel: 'ផ្នែកការងារ',
      crumbsLabel: 'ផ្លូវរុករក',
      crumbRoot: 'ការងារ',
      crumbMid: 'rayucode-web',
      prev: 'មុន',
      next: 'បន្ទាប់',
      tabs: {
        overview: {
          label: 'ទិដ្ឋភាពទូទៅ',
          stats: [
            ['ដំណើរការ', '99.98%'],
            ['សំណើ', '2.4M'],
            ['p95 latency', '312 ms'],
          ],
        },
        usage: {
          label: 'ការប្រើប្រាស់',
          note: 'ថូខឹនវដ្តវិក្កយបត្រនេះ',
          tokens: '1,240,000',
          den: '/ 2,000,000 ថូខឹន · 62%',
        },
        keys: {
          label: 'កូនសោ API',
          rows: [
            { key: 'rk_live_••••7f3a', label: 'សកម្ម' },
            { key: 'rk_live_••••0b91', label: 'អានតែប៉ុណ្ណោះ' },
          ],
        },
      },
    },
    tables: {
      title: 'តារាង',
      lede: 'ជួរតឹងៗ លេខស្មើគ្នា និងស្ថានភាពដែលផ្គូផ្គងរូបតំណាងជាមួយពាក្យ — តម្រៀបជួរឈរ ឬកាត់បន្ថយបញ្ជី។',
      panelTitle: 'សមាជិកការងារ',
      panelHint: 'ស្វែងរកតាមឈ្មោះ ឬអ៊ីមែល ត្រងតាមស្ថានភាព; តម្រៀបតាមឈ្មោះ គម្រោង ឬស្ថានភាព។',
      search: 'ស្វែងរកសមាជិក',
      searchLabel: 'ស្វែងរកសមាជិក',
      filterLabel: 'ត្រងតាមស្ថានភាព',
      all: 'គ្រប់ស្ថានភាព',
      count: '{n} ក្នុងចំណោម 5 សមាជិក',
      cols: { name: 'សមាជិក', plan: 'គម្រោង', status: 'ស្ថានភាព', seen: 'ប្រើចុងក្រោយ' },
      planNames: { starter: 'Starter', pro: 'Pro', team: 'Team' },
      statusNames: { active: 'សកម្ម', pending: 'កំពុងរង់ចាំ', revoked: 'បានដកចេញ' },
      rows: [
        { id: 'sc', name: 'សុខា ចាន់', email: 'sokha@rayucode.com', plan: 'pro', status: 'active', seen: '2 នាទីមុន' },
        { id: 'dl', name: 'ដារា លឹម', email: 'dara@rayucode.com', plan: 'team', status: 'pending', seen: '1 ម៉ោងមុន' },
        { id: 'mk', name: 'ម៉ាលី កែវ', email: 'maly@rayucode.com', plan: 'starter', status: 'revoked', seen: 'ម្សិលមិញ' },
        { id: 'vh', name: 'វិចិត្រ ហេង', email: 'vichea@rayucode.com', plan: 'pro', status: 'active', seen: '5 ម៉ោងមុន' },
        { id: 'sk', name: 'សុភ័ក្ត្រា គឹម', email: 'sopheak@rayucode.com', plan: 'team', status: 'active', seen: '3 ថ្ងៃមុន' },
      ],
      caption: 'សមាជិកការងារ តម្រៀបតាមឈ្មោះ គម្រោង និងស្ថានភាព',
      emptyTitle: 'គ្មានសមាជិកត្រូវគ្នា',
      emptyBody: 'សូមសាកឈ្មោះផ្សេង ឬសម្អាតតម្រងដើម្បីបង្ហាញអ្នកទាំងអស់វិញ។',
      clear: 'សម្អាតតម្រង',
    },
    dialogs: {
      title: 'ប្រអប់សន្ទនា',
      lede: 'ប្រអប់ modal ដើមរក្សា focus និងបិទដោយ Esc; លទ្ធផលបង្ហាញជា toast ដែលអាចបិទ និងផ្អាកពេលអ្នករំកិល ឬអានវា។',
      overlays: 'ស្រទាប់លើ',
      overlaysHint: 'បើកដោយ showModal() លើធាតុ dialog ដើមរបស់កម្មវិធីរុករក។',
      openForm: 'បង្កើតកូនសោ API',
      openDanger: 'លុបកូនសោ API',
      rules: [
        'Esc បិទ ហើយ focus ត្រឡប់ទៅប៊ូតុងបើកវិញ។',
        'ចុចខាងក្រៅបោះបង់ដោយគ្មានផលប៉ះពាល់។',
        'ប្រអប់បំផ្លាញបញ្ជាក់ឈ្មោះកូនសោ និងសកម្មភាពឡើងវិញ។',
      ],
      feedback: 'Toast',
      feedbackHint: 'បិទដោយស្វ័យប្រវត្តិក្រោយ 6 វិនាទី · hover ឬ focus ផ្អាកកម្មវិធីកំណត់ពេល។',
      toastIdle: 'មិនទាន់មាន toast — សូមប្រើប៊ូតុងខាងឆ្វេង។ គ្រាន់តែ demo ប៉ុណ្ណោះ គ្មានអ្វីបញ្ជូន ឬលុបឡើយ។',
      dismiss: 'បិទការជូនដំណឹង',
      formEyebrow: 'សញ្ញាបត្រថ្មី',
      formTitle: 'បង្កើតកូនសោ API',
      formBody: 'ដាក់ឈ្មោះកូនសោតាមសេវាដែលនឹងប្រើវា។ អ្នកអាចដកវាបានគ្រប់ពេល។',
      keyName: 'ឈ្មោះកូនសោ',
      keyDefault: 'Production',
      cancel: 'បោះបង់',
      create: 'បង្កើតកូនសោ',
      dangerEyebrow: 'មិនអាចត្រឡប់វិញ',
      dangerTitle: 'លុបកូនសោ API?',
      dangerBody: 'ការដក rk_live_••••7f3a បញ្ឈប់រាល់សំណើដែលប្រើវាភ្លាមៗ។ មិនអាចត្រឡប់វិញបានទេ។',
      confirm: 'លុបកូនសោ',
      toastCreated: 'បានបង្កើតកូនសោ API “Production”។',
      toastDeleted: 'បានលុបកូនសោ rk_live_••••7f3a (demo)។',
    },
  },
};

function Head({ index, tag, title, lede }) {
  return (
    <header className="lib-head">
      <p className="lib-kicker">
        <span className="lib-kicker-dot" aria-hidden="true" />
        <span>{index}</span>
        <span className="lib-kicker-sep" aria-hidden="true">/</span>
        <span>{tag}</span>
      </p>
      <h2 className="lib-title">{title}</h2>
      <p className="lib-lede">{lede}</p>
    </header>
  );
}

function PanelHead({ title, hint }) {
  return (
    <div className="lib-panel-head">
      <h3>{title}</h3>
      {hint ? <p>{hint}</p> : null}
    </div>
  );
}

function Buttons({ copy }) {
  const c = copy.buttons;
  const [last, setLast] = useState('');
  const [autoRun, setAutoRun] = useState(true);
  const [loading, setLoading] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const note = (label) => setLast(c.fired.replace('{x}', label));
  const save = () => {
    if (loading) return;
    setLoading(true);
    timer.current = setTimeout(() => {
      setLoading(false);
      setLast(c.saved);
    }, 1100);
  };
  return (
    <div className="lib-root">
      <Head index="01" tag="Buttons" title={c.title} lede={c.lede} />
      <div className="lib-grid lib-grid--2">
        <section className="ds-panel lib-panel">
          <PanelHead title={c.variants} hint={c.variantsHint} />
          <div className="lib-pad lib-stack">
            <div className="lib-row">
              <button type="button" className="ds-btn" onClick={save} aria-busy={loading || undefined}>
                {loading
                  ? <LoaderCircle className="lib-spin" size={16} aria-hidden="true" />
                  : <Check size={16} aria-hidden="true" />}
                {loading ? c.saving : c.save}
              </button>
              <button type="button" className="ds-btn secondary" onClick={() => note(c.preview)}>{c.preview}</button>
              <button type="button" className="ds-btn ghost" onClick={() => note(c.duplicate)}>{c.duplicate}</button>
              <button type="button" className="ds-btn danger" onClick={() => note(c.revoke)}>
                <Trash2 size={16} aria-hidden="true" />{c.revoke}
              </button>
            </div>
            <div className="lib-row">
              <button type="button" className="ds-btn secondary" aria-pressed={autoRun} onClick={() => setAutoRun((on) => !on)}>
                <span className={`lib-dot${autoRun ? ' is-on' : ''}`} aria-hidden="true" />
                {c.autoRun}
              </button>
              <button type="button" className="ds-btn ghost lib-icon-btn" aria-label={c.copy} onClick={() => note(c.copy)}>
                <Copy size={18} aria-hidden="true" />
              </button>
              <a className="lib-linkbtn" href="#buttons" onClick={(event) => event.preventDefault()}>{c.docs}</a>
            </div>
            <p className="lib-status" role="status" aria-live="polite">
              {last ? <CircleCheck size={16} aria-hidden="true" /> : null}
              <span>{last || c.idle}</span>
            </p>
          </div>
        </section>
        <section className="ds-panel lib-panel">
          <PanelHead title={c.states} hint={c.statesHint} />
          <div className="lib-pad">
            <ul className="lib-states">
              {STATE_KEYS.map((key, index) => (
                <li key={key} className="lib-state">
                  <button
                    type="button"
                    className={`ds-btn${key === 'default' || key === 'loading' ? '' : ` lib-btn--${key}`}`}
                    disabled={key === 'disabled'}
                    aria-busy={key === 'loading' || undefined}
                    onClick={key === 'disabled' || key === 'loading' ? undefined : save}
                  >
                    {key === 'loading' ? <LoaderCircle className="lib-spin" size={16} aria-hidden="true" /> : null}
                    {key === 'loading' ? c.saving : c.save}
                  </button>
                  <span className="lib-cap">{c.stateCaps[index]}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
      <section className="ds-panel lib-panel">
        <PanelHead title={c.sizes} hint={c.sizesHint} />
        <ul className="lib-pad lib-sizes">
          {SIZE_STEPS.map((step) => (
            <li key={step.tone} className="lib-size">
              <span className="lib-size-key" aria-hidden="true">{step.key}</span>
              <button type="button" className={`ds-btn lib-btn--size-${step.tone}`} onClick={() => note(`${step.name} · ${c.save}`)}>
                {c.save}
              </button>
              <span className="lib-spec"><b>{step.key}</b> {step.name} · {step.px}px</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Forms({ copy }) {
  const c = copy.forms;
  const uid = useId();
  const emailRef = useRef(null);
  const [values, setValues] = useState({ email: '', role: 'member' });
  const [touched, setTouched] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [switches, setSwitches] = useState([true, false]);
  const problem = !values.email.trim() ? c.required : EMAIL_RE.test(values.email.trim()) ? '' : c.invalid;
  const showError = Boolean(problem) && (touched || attempted);
  const emailId = `${uid}-email`;
  const roleId = `${uid}-role`;
  const errId = `${uid}-email-error`;
  const helpId = `${uid}-email-help`;
  const update = (patch) => {
    setValues((current) => ({ ...current, ...patch }));
    setSaved(false);
  };
  const submit = (event) => {
    event.preventDefault();
    setAttempted(true);
    if (problem) {
      setSaved(false);
      requestAnimationFrame(() => emailRef.current?.focus());
      return;
    }
    setSaved(true);
  };
  const reset = () => {
    setValues({ email: '', role: 'member' });
    setTouched(false);
    setAttempted(false);
    setSaved(false);
    setSwitches([true, false]);
  };
  return (
    <div className="lib-root">
      <Head index="02" tag="Forms" title={c.title} lede={c.lede} />
      <div className="lib-grid lib-grid--form">
        <form className="ds-panel lib-panel" onSubmit={submit} noValidate>
          <PanelHead title={c.details} hint={c.detailsHint} />
          <div className="lib-pad lib-stack">
            {showError && attempted ? (
              <div className="lib-summary" role="alert">
                <CircleAlert size={18} aria-hidden="true" />
                <div>
                  <p className="lib-summary-title">{c.fixTitle}</p>
                  <a href={`#${emailId}`} onClick={(event) => { event.preventDefault(); emailRef.current?.focus(); }}>
                    {c.emailLabel}: {problem}
                  </a>
                </div>
              </div>
            ) : null}
            <div className="lib-field">
              <label className="lib-label" htmlFor={emailId}>
                {c.emailLabel}
                <span className="lib-req">{c.requiredTag}</span>
              </label>
              <input
                ref={emailRef}
                id={emailId}
                className="ds-input"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={c.emailPlaceholder}
                value={values.email}
                aria-invalid={showError ? 'true' : undefined}
                aria-describedby={showError ? `${errId} ${helpId}` : helpId}
                onChange={(event) => update({ email: event.target.value })}
                onBlur={() => setTouched(true)}
              />
              {showError ? (
                <p className="lib-error" id={errId}>
                  <CircleAlert size={15} aria-hidden="true" />
                  <span>{problem}</span>
                </p>
              ) : null}
              <p className="lib-help" id={helpId}>{c.emailHelp}</p>
            </div>
            <div className="lib-field">
              <label className="lib-label" htmlFor={roleId}>{c.roleLabel}</label>
              <select id={roleId} className="ds-input" value={values.role} onChange={(event) => update({ role: event.target.value })}>
                {ROLE_KEYS.map((key) => <option key={key} value={key}>{c.roleNames[key]}</option>)}
              </select>
              <p className="lib-help">{c.roleHelp}</p>
            </div>
            <div className="lib-actions">
              <button type="submit" className="ds-btn">{c.submit}</button>
              <button type="button" className="ds-btn ghost" onClick={reset}>{c.reset}</button>
            </div>
            {saved ? (
              <p className="lib-status is-ok" role="status">
                <CircleCheck size={16} aria-hidden="true" />
                <span>{c.saved}</span>
              </p>
            ) : null}
          </div>
        </form>
        <section className="ds-panel lib-panel">
          <PanelHead title={c.prefs} hint={c.prefsHint} />
          <div className="lib-pad lib-stack">
            <ul className="lib-switches">
              {c.switchCopy.map((item, index) => (
                <li key={item.label} className="lib-switch-row">
                  <div>
                    <p className="lib-switch-label" id={`${uid}-sw-${index}`}>{item.label}</p>
                    <p className="lib-help" id={`${uid}-swh-${index}`}>{item.help}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    className="lib-switch"
                    aria-checked={switches[index]}
                    aria-labelledby={`${uid}-sw-${index}`}
                    aria-describedby={`${uid}-swh-${index}`}
                    onClick={() => setSwitches((prev) => prev.map((on, i) => (i === index ? !on : on)))}
                  >
                    <span className="lib-switch-knob" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="lib-help">
              {c.kbdHint}: <kbd className="lib-kbd">Tab</kbd> <kbd className="lib-kbd">Space</kbd>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const clear = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);
  const arm = useCallback(() => {
    clear();
    timer.current = setTimeout(() => setToast(null), 6000);
  }, [clear]);
  useEffect(() => clear, [clear]);
  const show = useCallback((tone, text) => {
    setToast({ tone, text });
    arm();
  }, [arm]);
  const dismiss = useCallback(() => {
    clear();
    setToast(null);
  }, [clear]);
  return { toast, show, dismiss, pause: clear, resume: arm };
}

function Cards({ copy }) {
  const c = copy.cards;
  const [range, setRange] = useState('d7');
  const usage = USAGE[range];
  return (
    <div className="lib-root">
      <Head index="03" tag="Cards" title={c.title} lede={c.lede} />
      <div className="lib-cards">
        <article className="ds-panel lib-card lib-card--feature">
          <div className="lib-card-top">
            <p className="lib-eyebrow">{range === 'd7' ? c.usage7 : c.usage30}</p>
            <div className="lib-seg" role="group" aria-label={c.rangeLabel}>
              {[['d7', '7D'], ['d30', '30D']].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={range === id} onClick={() => setRange(id)}>{label}</button>
              ))}
            </div>
          </div>
          <p className="lib-metric">
            <span className="lib-metric-num">{usage.num}</span>
            <span className="lib-metric-den">/ {usage.den} {c.credits}</span>
          </p>
          <div
            className="lib-meter"
            role="progressbar"
            aria-label={c.rangeLabel}
            aria-valuemin={0}
            aria-valuemax={usage.max}
            aria-valuenow={usage.now}
          >
            <span style={{ width: `${usage.pct}%` }} />
          </div>
          <div className="lib-bars" aria-hidden="true">
            {usage.bars.map((height, index) => (
              <span
                key={index}
                className={index === usage.bars.length - 1 ? 'is-now' : undefined}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <div className="lib-card-foot">
            <span className="lib-meta">{c.resets}</span>
            <span className="lib-chip is-ok"><CircleCheck size={14} aria-hidden="true" />{c.onTrack}</span>
          </div>
        </article>
        <article className="ds-panel lib-card">
          <p className="lib-eyebrow">{c.keysLabel}</p>
          <p className="lib-metric">
            <span className="lib-metric-num">2</span>
            <span className="lib-metric-den">/ 5 {c.keysUnit}</span>
          </p>
          <ul className="lib-keylist">
            {c.keys.map((item) => (
              <li key={item.name}>
                <span className="lib-keyname">{item.name}</span>
                <span className="lib-meta">{item.meta}</span>
              </li>
            ))}
          </ul>
        </article>
        <article className="ds-panel lib-card lib-card--inset">
          <p className="lib-eyebrow">{c.planLabel}</p>
          <p className="lib-plan">{c.planName}</p>
          <p className="lib-meta lib-plan-desc">{c.planDesc}</p>
          <ul className="lib-card-specs" aria-label={c.specsLabel}>
            {c.specs.map((spec) => <li key={spec}>{spec}</li>)}
          </ul>
        </article>
      </div>
      <p className="lib-note">{c.note}</p>
    </div>
  );
}

function Navigation({ copy }) {
  const c = copy.navigation;
  const uid = useId();
  const [active, setActive] = useState('overview');
  const tabRefs = useRef([]);
  const index = TABS.indexOf(active);
  const wrap = (value) => (value + TABS.length) % TABS.length;
  const select = (next) => setActive(TABS[wrap(next)]);
  const focusTab = (next) => {
    select(next);
    tabRefs.current[wrap(next)]?.focus();
  };
  const onTabKeyDown = (event) => {
    if (event.key === 'ArrowRight') focusTab(index + 1);
    else if (event.key === 'ArrowLeft') focusTab(index - 1);
    else if (event.key === 'Home') focusTab(0);
    else if (event.key === 'End') focusTab(TABS.length - 1);
    else return;
    event.preventDefault();
  };
  const current = c.tabs[active];
  return (
    <div className="lib-root">
      <Head index="04" tag="Navigation" title={c.title} lede={c.lede} />
      <section className="ds-panel lib-panel">
        <nav className="lib-crumbs" aria-label={c.crumbsLabel}>
          <span>{c.crumbRoot}</span>
          <ChevronRight size={13} aria-hidden="true" />
          <span>{c.crumbMid}</span>
          <ChevronRight size={13} aria-hidden="true" />
          <span aria-current="page">{current.label}</span>
        </nav>
        <div className="lib-tablist" role="tablist" aria-label={c.tabsLabel} onKeyDown={onTabKeyDown}>
          {TABS.map((id, i) => (
            <button
              key={id}
              ref={(node) => { tabRefs.current[i] = node; }}
              type="button"
              role="tab"
              id={`${uid}-tab-${id}`}
              className="lib-tab"
              aria-selected={active === id}
              aria-controls={`${uid}-panel`}
              tabIndex={active === id ? 0 : -1}
              onClick={() => setActive(id)}
            >
              {c.tabs[id].label}
              {id === 'keys' ? <span className="lib-tab-count">2</span> : null}
            </button>
          ))}
        </div>
        <div
          className="lib-tabpanel"
          role="tabpanel"
          id={`${uid}-panel`}
          aria-labelledby={`${uid}-tab-${active}`}
          tabIndex={0}
          key={active}
        >
          {active === 'overview' ? (
            <dl className="lib-stats">
              {c.tabs.overview.stats.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {active === 'usage' ? (
            <div className="lib-stack">
              <p className="lib-meta">{c.tabs.usage.note}</p>
              <div
                className="lib-meter"
                role="progressbar"
                aria-label={c.tabs.usage.note}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={62}
              >
                <span style={{ width: '62%' }} />
              </div>
              <p className="lib-usage-row">
                <span className="lib-mono">{c.tabs.usage.tokens}</span>
                <span className="lib-meta">{c.tabs.usage.den}</span>
              </p>
            </div>
          ) : null}
          {active === 'keys' ? (
            <ul className="lib-keylist lib-keylist--nav">
              {c.tabs.keys.rows.map((row) => (
                <li key={row.key}>
                  <span className="lib-mono">{row.key}</span>
                  <span className="lib-chip is-ok"><CircleCheck size={14} aria-hidden="true" />{row.label}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="lib-pager">
          <button type="button" className="ds-btn ghost" onClick={() => select(index - 1)}>
            <ChevronLeft size={16} aria-hidden="true" />{c.prev}
          </button>
          <span className="lib-meta lib-pager-pos">{index + 1} / {TABS.length}</span>
          <button type="button" className="ds-btn ghost" onClick={() => select(index + 1)}>
            {c.next}<ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}

function Tables({ copy }) {
  const c = copy.tables;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' });
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = c.rows.filter((row) => (
      (filter === 'all' || row.status === filter)
      && (!needle || `${row.name} ${row.email} ${c.planNames[row.plan]}`.toLowerCase().includes(needle))
    ));
    const sign = sort.dir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sort.key === 'name') return a.name.localeCompare(b.name) * sign;
      if (sort.key === 'plan') return (PLAN_RANK[a.plan] - PLAN_RANK[b.plan]) * sign;
      return (STATUS_RANK[a.status] - STATUS_RANK[b.status]) * sign;
    });
    return list;
  }, [c, filter, query, sort]);
  const toggleSort = (key) => setSort((prev) => ({
    key,
    dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc',
  }));
  const sortIcon = (key) => {
    if (sort.key !== key) return <ChevronsUpDown size={14} aria-hidden="true" className="lib-sort-idle" />;
    if (sort.dir === 'asc') return <ChevronUp size={14} aria-hidden="true" />;
    return <ChevronDown size={14} aria-hidden="true" />;
  };
  const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('');
  return (
    <div className="lib-root">
      <Head index="05" tag="Tables" title={c.title} lede={c.lede} />
      <section className="ds-panel lib-panel">
        <PanelHead title={c.panelTitle} hint={c.panelHint} />
        <div className="lib-toolbar">
          <div className="lib-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="ds-input lib-search-input"
              value={query}
              placeholder={c.search}
              aria-label={c.searchLabel}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select
            className="ds-input lib-filter"
            value={filter}
            aria-label={c.filterLabel}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">{c.all}</option>
            {['active', 'pending', 'revoked'].map((status) => (
              <option key={status} value={status}>{c.statusNames[status]}</option>
            ))}
          </select>
          <p className="lib-count" role="status" aria-live="polite">{c.count.replace('{n}', String(rows.length))}</p>
        </div>
        {rows.length === 0 ? (
          <div className="lib-empty">
            <p className="lib-empty-title">{c.emptyTitle}</p>
            <p className="lib-help">{c.emptyBody}</p>
            <button type="button" className="ds-btn secondary" onClick={() => { setQuery(''); setFilter('all'); }}>
              {c.clear}
            </button>
          </div>
        ) : (
          <div className="lib-tablewrap">
            <table className="lib-table">
              <caption className="ds-sr-only">{c.caption}</caption>
              <thead>
                <tr>
                  {TABLE_COLS.map((key) => (
                    <th
                      key={key}
                      scope="col"
                      aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button type="button" className="lib-sort" onClick={() => toggleSort(key)}>
                        {c.cols[key]}{sortIcon(key)}
                      </button>
                    </th>
                  ))}
                  <th scope="col">{c.cols.seen}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td data-label={c.cols.name}>
                      <span className="lib-member">
                        <span className="lib-avatar" aria-hidden="true">{initials(row.name)}</span>
                        <span className="lib-member-text">
                          <span className="lib-member-name">{row.name}</span>
                          <span className="lib-member-mail">{row.email}</span>
                        </span>
                      </span>
                    </td>
                    <td data-label={c.cols.plan}>{c.planNames[row.plan]}</td>
                    <td data-label={c.cols.status}>
                      <span className={`lib-chip is-${STATUS_TONE[row.status]}`}>
                        {row.status === 'active' ? <CircleCheck size={14} aria-hidden="true" /> : null}
                        {row.status === 'pending' ? <CircleAlert size={14} aria-hidden="true" /> : null}
                        {row.status === 'revoked' ? <CircleX size={14} aria-hidden="true" /> : null}
                        {c.statusNames[row.status]}
                      </span>
                    </td>
                    <td data-label={c.cols.seen} className="lib-seen">{row.seen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Dialogs({ copy }) {
  const c = copy.dialogs;
  const uid = useId();
  const formRef = useRef(null);
  const confirmRef = useRef(null);
  const { toast, show, dismiss, pause, resume } = useToast();
  const onBackdrop = (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  };
  return (
    <div className="lib-root">
      <Head index="06" tag="Dialogs" title={c.title} lede={c.lede} />
      <div className="lib-grid lib-grid--2">
        <section className="ds-panel lib-panel">
          <PanelHead title={c.overlays} hint={c.overlaysHint} />
          <div className="lib-pad lib-stack">
            <div className="lib-row">
              <button type="button" className="ds-btn" onClick={() => formRef.current?.showModal()}>
                <Plus size={16} aria-hidden="true" />{c.openForm}
              </button>
              <button type="button" className="ds-btn danger" onClick={() => confirmRef.current?.showModal()}>
                <Trash2 size={16} aria-hidden="true" />{c.openDanger}
              </button>
            </div>
            <ul className="lib-rules">
              {c.rules.map((rule) => (
                <li key={rule}><Check size={15} aria-hidden="true" /><span>{rule}</span></li>
              ))}
            </ul>
          </div>
        </section>
        <section className="ds-panel lib-panel">
          <PanelHead title={c.feedback} hint={c.feedbackHint} />
          <div className="lib-pad lib-stack">
            <div className="lib-toast-slot" aria-live="polite" aria-atomic="true">
              {toast ? (
                <div
                  className={`lib-toast is-${toast.tone}`}
                  onMouseEnter={pause}
                  onMouseLeave={resume}
                  onFocus={pause}
                  onBlur={resume}
                >
                  {toast.tone === 'ok'
                    ? <CircleCheck size={18} aria-hidden="true" />
                    : <Trash2 size={18} aria-hidden="true" />}
                  <p>{toast.text}</p>
                  <button type="button" className="lib-toast-x" aria-label={c.dismiss} onClick={dismiss}>
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <p className="lib-help">{c.toastIdle}</p>
              )}
            </div>
          </div>
        </section>
      </div>

      <dialog
        ref={formRef}
        className="lib-dialog"
        aria-labelledby={`${uid}-form-title`}
        onClick={onBackdrop}
      >
        <form
          className="lib-dialog-body"
          onSubmit={(event) => {
            event.preventDefault();
            formRef.current?.close();
            show('ok', c.toastCreated);
          }}
        >
          <div className="lib-dialog-head">
            <p className="lib-eyebrow">{c.formEyebrow}</p>
            <h3 id={`${uid}-form-title`}>{c.formTitle}</h3>
            <p className="lib-help">{c.formBody}</p>
          </div>
          <div className="lib-field">
            <label className="lib-label" htmlFor={`${uid}-key`}>{c.keyName}</label>
            <input id={`${uid}-key`} className="ds-input" defaultValue={c.keyDefault} />
          </div>
          <div className="lib-dialog-foot">
            <button type="button" className="ds-btn secondary" onClick={() => formRef.current?.close()}>{c.cancel}</button>
            <button type="submit" className="ds-btn">{c.create}</button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={confirmRef}
        className="lib-dialog"
        aria-labelledby={`${uid}-danger-title`}
        aria-describedby={`${uid}-danger-body`}
        onClick={onBackdrop}
      >
        <div className="lib-dialog-body">
          <div className="lib-dialog-head">
            <p className="lib-eyebrow is-danger">{c.dangerEyebrow}</p>
            <h3 id={`${uid}-danger-title`}>{c.dangerTitle}</h3>
            <p className="lib-help" id={`${uid}-danger-body`}>{c.dangerBody}</p>
          </div>
          <div className="lib-dialog-foot">
            <button type="button" className="ds-btn secondary" onClick={() => confirmRef.current?.close()}>
              {c.cancel}
            </button>
            <button
              type="button"
              className="ds-btn danger"
              onClick={() => {
                confirmRef.current?.close();
                show('danger', c.toastDeleted);
              }}
            >
              {c.confirm}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export default function Library(props) {
  const { section, lang = 'en' } = props;
  const copy = COPY[lang] || COPY.en;
  if (section === 'buttons') return <Buttons copy={copy} />;
  if (section === 'forms') return <Forms copy={copy} />;
  if (section === 'cards') return <Cards copy={copy} />;
  if (section === 'navigation') return <Navigation copy={copy} />;
  if (section === 'tables') return <Tables copy={copy} />;
  if (section === 'dialogs') return <Dialogs copy={copy} />;
  return <Foundations {...props} />;
}
