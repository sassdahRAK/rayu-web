'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Accessibility,
  BookOpen,
  ChevronRight,
  Compass,
  Gauge,
  Gem,
  LayoutDashboard,
  LayoutPanelTop,
  Megaphone,
  Menu,
  Monitor,
  Moon,
  MousePointerClick,
  Palette,
  PanelsTopLeft,
  RotateCcw,
  Ruler,
  Shapes,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Table2,
  Tablet,
  TextCursorInput,
  Type,
  X,
} from 'lucide-react';
import Overview from './Overview';
import Library from './Library';
import Examples from './Examples';

const NAV_GROUPS = [
  {
    id: 'root',
    label: null,
    items: [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }],
  },
  {
    id: 'foundations',
    label: 'Foundations',
    items: [
      { id: 'brand', label: 'Brand', icon: Gem },
      { id: 'colors', label: 'Colors', icon: Palette },
      { id: 'typography', label: 'Typography', icon: Type },
      { id: 'spacing', label: 'Spacing', icon: Ruler },
      { id: 'icons', label: 'Icons', icon: Shapes },
      { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
    ],
  },
  {
    id: 'components',
    label: 'Components',
    items: [
      { id: 'buttons', label: 'Buttons', icon: MousePointerClick },
      { id: 'forms', label: 'Forms', icon: TextCursorInput },
      { id: 'cards', label: 'Cards', icon: LayoutPanelTop },
      { id: 'navigation', label: 'Navigation', icon: Compass },
      { id: 'tables', label: 'Tables', icon: Table2 },
      { id: 'dialogs', label: 'Dialogs', icon: PanelsTopLeft },
    ],
  },
  {
    id: 'examples',
    label: 'Page examples',
    items: [
      { id: 'marketing', label: 'Marketing', icon: Megaphone },
      { id: 'documentation', label: 'Documentation', icon: BookOpen },
      { id: 'dashboard', label: 'Dashboard', icon: Gauge },
      { id: 'admin', label: 'Admin', icon: ShieldCheck },
    ],
  },
];

const SUBTITLES = {
  brand: 'The RayuCode mark and wordmark, with the clear space that keeps them recognizable.',
  colors: 'Blue Aurora surfaces, text roles and the measured action-blue stack across both themes.',
  typography: 'Display, body and mono roles for Latin and Khmer, with scale, weight and leading.',
  spacing: 'A 4px rhythm, layout widths and the radius steps that hold every surface together.',
  icons: 'Lucide at consistent sizes and stroke, used as functional signposts rather than decoration.',
  accessibility: 'Contrast, focus, target size and motion rules checked against WCAG 2.2 AA.',
  buttons: 'Four variants and four sizes, with the states every action has to show.',
  forms: 'Labels, controls, validation and field layout for clear data entry.',
  cards: 'Surface hierarchy, radius and padding for grouped content.',
  navigation: 'Site chrome, sidebars and tabs that keep location obvious.',
  tables: 'Dense, scannable rows with tabular numerals and clear status.',
  dialogs: 'Focused overlays for confirmation, forms and irreversible actions.',
  marketing: 'A landing page composed from the system: hero, proof and a single clear action.',
  documentation: 'A reading surface with navigation, prose and code.',
  dashboard: 'An operating view with a workspace title, usage cards and tables.',
  admin: 'A denser staff console built for speed and keyboard work.',
};

const SECTION_MAP = {};
NAV_GROUPS.forEach((group) => {
  group.items.forEach((item) => {
    SECTION_MAP[item.id] = {
      ...item,
      group: group.label || 'Design System',
      subtitle: SUBTITLES[item.id] || '',
    };
  });
});

const SECTION_IDS = Object.keys(SECTION_MAP);
const EXAMPLE_IDS = new Set(['marketing', 'documentation', 'dashboard', 'admin']);

const STORAGE_KEY = 'rayu-ds-preview:v1';
const DEFAULT_SECTION = 'overview';

const DEFAULT_PREFS = {
  version: 'proposed',
  theme: 'dark',
  lang: 'en',
  density: 'balanced',
  scale: 1,
  viewport: 'desktop',
};

const VERSION_IDS = ['current', 'proposed', 'compare'];
const THEME_IDS = ['dark', 'light'];
const LANG_IDS = ['en', 'km', 'both'];
const DENSITY_IDS = ['compact', 'balanced', 'spacious'];
const SCALE_VALUES = [1, 1.5, 2];
const VIEWPORT_IDS = ['desktop', 'tablet', 'mobile'];

const VERSIONS = [
  { id: 'current', label: 'Current' },
  { id: 'proposed', label: 'Proposed' },
  { id: 'compare', label: 'Compare' },
];

const VIEWPORTS = [
  { id: 'desktop', label: 'Desktop', icon: Monitor },
  { id: 'tablet', label: 'Tablet', icon: Tablet },
  { id: 'mobile', label: 'Mobile', icon: Smartphone },
];

const LANGUAGES = [
  { id: 'en', short: 'EN', name: 'English' },
  { id: 'km', short: 'KM', name: 'Khmer' },
  { id: 'both', short: 'Both', name: 'English and Khmer' },
];

const DENSITIES = [
  { id: 'compact', label: 'Compact' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'spacious', label: 'Spacious' },
];

const SCALES = [
  { value: 1, label: '100%' },
  { value: 1.5, label: '150%' },
  { value: 2, label: '200%' },
];

const LANGUAGE_NAMES = {
  en: 'English',
  km: 'Khmer',
};

const VERSION_NAMES = {
  current: 'Current',
  proposed: 'Proposed',
};

function normalizePrefs(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const numericScale = Number(source.scale);
  return {
    version: VERSION_IDS.includes(source.version) ? source.version : DEFAULT_PREFS.version,
    theme: THEME_IDS.includes(source.theme) ? source.theme : DEFAULT_PREFS.theme,
    lang: LANG_IDS.includes(source.lang) ? source.lang : DEFAULT_PREFS.lang,
    density: DENSITY_IDS.includes(source.density) ? source.density : DEFAULT_PREFS.density,
    scale: SCALE_VALUES.includes(numericScale) ? numericScale : DEFAULT_PREFS.scale,
    viewport: VIEWPORT_IDS.includes(source.viewport) ? source.viewport : DEFAULT_PREFS.viewport,
  };
}

function readHashSection() {
  if (typeof window === 'undefined') return null;
  const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  return SECTION_IDS.includes(raw) ? raw : null;
}

export default function Page() {
  const [section, setSection] = useState(DEFAULT_SECTION);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const settingsButtonRef = useRef(null);
  const popoverRef = useRef(null);
  const menuButtonRef = useRef(null);
  const sidebarRef = useRef(null);
  const sidebarCloseRef = useRef(null);
  const skippedFirstScroll = useRef(false);

  const setPref = useCallback((key, value) => {
    setPrefs((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
  }, []);

  const resetViewSettings = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      density: DEFAULT_PREFS.density,
      scale: DEFAULT_PREFS.scale,
    }));
  }, []);

  const navigate = useCallback((id) => {
    if (!SECTION_IDS.includes(id)) return;
    setSection(id);
    setSidebarOpen(false);
    setSettingsOpen(false);
    if (typeof window !== 'undefined') {
      const target = `#${id}`;
      if (window.location.hash !== target) {
        window.history.pushState(null, '', target);
      }
    }
  }, []);

  const closeSettings = useCallback((returnFocus) => {
    setSettingsOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => settingsButtonRef.current?.focus());
    }
  }, []);

  const closeSidebar = useCallback((returnFocus = false) => {
    setSidebarOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => menuButtonRef.current?.focus());
    }
  }, []);

  // Restore saved choices and deep-link section on first mount.
  useEffect(() => {
    let savedPrefs = DEFAULT_PREFS;
    let savedSection = DEFAULT_SECTION;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        savedPrefs = normalizePrefs(parsed);
        if (parsed && SECTION_IDS.includes(parsed.section)) {
          savedSection = parsed.section;
        }
      }
    } catch {
      // Storage can be unavailable (private mode, blocked cookies); defaults still work.
    }
    const fromHash = readHashSection();
    setPrefs(savedPrefs);
    setSection(fromHash || savedSection);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return undefined;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...prefs, section }));
    } catch {
      // Ignore quota and availability failures: the preview remains usable.
    }
    return undefined;
  }, [hydrated, prefs, section]);

  // Keep the URL hash in sync with the active section.
  useEffect(() => {
    if (!hydrated) return;
    const target = `#${section}`;
    if (window.location.hash !== target) {
      window.history.replaceState(null, '', target);
    }
  }, [hydrated, section]);

  useEffect(() => {
    const syncFromLocation = () => {
      const next = readHashSection();
      if (next) {
        setSection(next);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  useEffect(() => {
    const meta = SECTION_MAP[section] || SECTION_MAP.overview;
    document.title =
      section === 'overview'
        ? 'RayuCode Design System · v1.0'
        : `${meta.label} · RayuCode Design System`;
  }, [section]);

  useEffect(() => {
    if (!skippedFirstScroll.current) {
      skippedFirstScroll.current = true;
      return;
    }
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [section]);

  // Close the mobile drawer when the viewport becomes desktop sized.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(min-width: 901px)');
    const onChange = (event) => {
      if (event.matches) setSidebarOpen(false);
    };
    if (query.addEventListener) query.addEventListener('change', onChange);
    else if (query.addListener) query.addListener(onChange);
    return () => {
      if (query.removeEventListener) query.removeEventListener('change', onChange);
      else if (query.removeListener) query.removeListener(onChange);
    };
  }, []);

  // Mobile drawer: lock page scroll, focus the close control, restore on exit.
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => sidebarCloseRef.current?.focus(), 30);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
    };
  }, [sidebarOpen]);

  // Escape closes whichever layer is open and returns focus to its trigger.
  useEffect(() => {
    if (!settingsOpen && !sidebarOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (settingsOpen) {
        event.preventDefault();
        closeSettings(true);
      } else if (sidebarOpen) {
        event.preventDefault();
        closeSidebar(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, sidebarOpen, closeSettings, closeSidebar]);

  // Settings popover: dismiss on outside pointer, move focus into the dialog.
  useEffect(() => {
    if (!settingsOpen) return undefined;
    const onPointerDown = (event) => {
      const target = event.target;
      if (popoverRef.current?.contains(target)) return;
      if (settingsButtonRef.current?.contains(target)) return;
      setSettingsOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    const timer = window.setTimeout(() => {
      const first = popoverRef.current?.querySelector('button');
      if (first instanceof HTMLElement) first.focus();
    }, 20);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.clearTimeout(timer);
    };
  }, [settingsOpen]);

  const handlePopoverKeyDown = useCallback((event) => {
    if (event.key !== 'Tab' || !popoverRef.current) return;
    const focusables = popoverRef.current.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey) {
      if (document.activeElement === first || !popoverRef.current.contains(document.activeElement)) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  const handleSidebarKeyDown = useCallback(
    (event) => {
      if (event.key !== 'Tab' || !sidebarOpen || !sidebarRef.current) return;
      const focusables = sidebarRef.current.querySelectorAll('a[href], button:not([disabled])');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [sidebarOpen]
  );

  const meta = SECTION_MAP[section] || SECTION_MAP.overview;
  const versionList = prefs.version === 'compare' ? ['current', 'proposed'] : [prefs.version];
  const langList = prefs.lang === 'both' ? ['en', 'km'] : [prefs.lang];
  const cells = [];
  versionList.forEach((version) => {
    langList.forEach((lang) => cells.push({ version, lang }));
  });

  const showVersionLabels = prefs.version === 'compare';
  const showLangLabels = prefs.lang === 'both';
  const showLabels = showVersionLabels || showLangLabels;
  const multiCell = cells.length > 1;
  const gridClass = !multiCell
    ? 'is-single'
    : prefs.viewport === 'tablet'
      ? 'is-multi is-forced'
      : 'is-multi';
  const settingsChanged =
    prefs.density !== DEFAULT_PREFS.density || prefs.scale !== DEFAULT_PREFS.scale;

  return (
    <div className="ds-app" data-theme={prefs.theme}>
      <a
        href="#ds-main"
        className="ds-skip"
        onClick={(event) => {
          event.preventDefault();
          const main = document.getElementById('ds-main');
          if (main) {
            main.focus({ preventScroll: true });
            main.scrollIntoView();
          }
        }}
      >
        Skip to content
      </a>
      <aside
        id="ds-sidebar"
        className={`ds-sidebar${sidebarOpen ? ' is-open' : ''}`}
        aria-label="Design system sections"
        ref={sidebarRef}
        onKeyDown={handleSidebarKeyDown}
      >
        <div className="ds-brand">
          <Image
            className="ds-logo"
            src="/brand/Fox.svg"
            width={30}
            height={30}
            alt=""
            unoptimized
            draggable={false}
          />
          <span className="ds-brand-name">RayuCode</span>
          <span className="ds-version" title="Design system version 1.0">
            v1.0
          </span>
          <button
            type="button"
            className="ds-icon-btn ds-side-close"
            ref={sidebarCloseRef}
            aria-label="Close navigation"
            onClick={() => closeSidebar(true)}
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <nav className="ds-nav" aria-label="Design system sections">
          {NAV_GROUPS.map((group) => (
            <div className="ds-nav-group" key={group.id}>
              {group.label ? <p className="ds-nav-label">{group.label}</p> : null}
              <ul className="ds-nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="ds-nav-item"
                        aria-current={active ? 'page' : undefined}
                        onClick={(event) => {
                          if (
                            event.metaKey ||
                            event.ctrlKey ||
                            event.shiftKey ||
                            event.altKey ||
                            event.button !== 0
                          ) {
                            return;
                          }
                          event.preventDefault();
                          navigate(item.id);
                        }}
                      >
                        <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span>{item.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="ds-side-foot">
          <p className="ds-side-status">
            <span className="ds-live-dot" aria-hidden="true" />
            Local preview
          </p>
          <p className="ds-side-fine">Draft proposal, not approved</p>
        </div>
      </aside>

      {sidebarOpen ? (
        <div className="ds-scrim" aria-hidden="true" onClick={() => closeSidebar(true)} />
      ) : null}

      <div className="ds-content">
        <header className="ds-header">
          <div className="ds-topbar">
            <div className="ds-topbar-left">
              <button
                type="button"
                className="ds-icon-btn ds-menu-btn"
                ref={menuButtonRef}
                aria-label="Open navigation"
                aria-expanded={sidebarOpen}
                aria-controls="ds-sidebar"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={17} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <nav aria-label="Breadcrumb" className="ds-crumb-wrap">
                <ol className="ds-crumb">
                  <li className="ds-crumb-root">Design System</li>
                  <li className="ds-crumb-sep" aria-hidden="true">
                    <ChevronRight size={13} strokeWidth={1.75} />
                  </li>
                  <li className="ds-crumb-current">
                    <span aria-current="page">{meta.label}</span>
                  </li>
                </ol>
              </nav>
            </div>

            <div className="ds-topbar-right">
              <div className="ds-theme-toggle" role="group" aria-label="Preview theme">
                <button
                  type="button"
                  aria-pressed={prefs.theme === 'dark'}
                  aria-label="Dark theme"
                  title="Dark theme"
                  onClick={() => setPref('theme', 'dark')}
                >
                  <Moon size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={prefs.theme === 'light'}
                  aria-label="Light theme"
                  title="Light theme"
                  onClick={() => setPref('theme', 'light')}
                >
                  <Sun size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              <div className="ds-settings-anchor">
                <button
                  type="button"
                  className={`ds-icon-btn ds-settings-btn${settingsOpen ? ' is-active' : ''}`}
                  ref={settingsButtonRef}
                  aria-label="Preview settings"
                  title="Preview settings"
                  aria-haspopup="dialog"
                  aria-expanded={settingsOpen}
                  aria-controls="ds-settings-dialog"
                  onClick={() => setSettingsOpen((open) => !open)}
                >
                  <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
                  {settingsChanged ? <span className="ds-modified-dot" aria-hidden="true" /> : null}
                </button>

                {settingsOpen ? (
                  <div
                    className="ds-popover"
                    id="ds-settings-dialog"
                    role="dialog"
                    aria-labelledby="ds-settings-title"
                    tabIndex={-1}
                    ref={popoverRef}
                    onKeyDown={handlePopoverKeyDown}
                  >
                    <div className="ds-pop-head">
                      <div>
                        <p className="ds-pop-title" id="ds-settings-title">
                          Preview settings
                        </p>
                        <p className="ds-pop-sub">Density and text scale for the specimens.</p>
                      </div>
                      <button
                        type="button"
                        className="ds-icon-btn ds-pop-close"
                        aria-label="Close settings"
                        onClick={() => closeSettings(true)}
                      >
                        <X size={14} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="ds-pop-section">
                      <span className="ds-pop-label" id="ds-density-label">
                        Density
                      </span>
                      <div className="ds-seg ds-seg--fill" role="group" aria-labelledby="ds-density-label">
                        {DENSITIES.map((density) => (
                          <button
                            key={density.id}
                            type="button"
                            aria-pressed={prefs.density === density.id}
                            onClick={() => setPref('density', density.id)}
                          >
                            {density.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="ds-pop-section">
                      <div className="ds-pop-label-row">
                        <span className="ds-pop-label" id="ds-scale-label">
                          Text scale
                        </span>
                        <span className="ds-pop-value">{Math.round(prefs.scale * 100)}%</span>
                      </div>
                      <div className="ds-seg ds-seg--fill" role="group" aria-labelledby="ds-scale-label">
                        {SCALES.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={prefs.scale === option.value}
                            onClick={() => setPref('scale', option.value)}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="ds-pop-foot">
                      <p className="ds-pop-note">
                        Density sets control height and rhythm. Scale enlarges specimen text.
                      </p>
                      <button type="button" className="ds-reset" onClick={resetViewSettings}>
                        <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
                        Reset
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="ds-toolbar">
            <div className="ds-toolbar-group ds-toolbar-version" role="group" aria-label="Preview version">
              <div className="ds-seg">
                {VERSIONS.map((version) => (
                  <button
                    key={version.id}
                    type="button"
                    aria-pressed={prefs.version === version.id}
                    onClick={() => setPref('version', version.id)}
                  >
                    {version.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="ds-toolbar-right">
              <div className="ds-toolbar-group" role="group" aria-label="Preview viewport">
                <div className="ds-seg ds-seg--icons">
                  {VIEWPORTS.map((viewport) => {
                    const Icon = viewport.icon;
                    return (
                      <button
                        key={viewport.id}
                        type="button"
                        aria-pressed={prefs.viewport === viewport.id}
                        aria-label={viewport.label}
                        title={`${viewport.label} viewport`}
                        onClick={() => setPref('viewport', viewport.id)}
                      >
                        <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <span className="ds-toolbar-divider" aria-hidden="true" />

              <div className="ds-toolbar-group" role="group" aria-label="Specimen language">
                <div className="ds-seg">
                  {LANGUAGES.map((language) => (
                    <button
                      key={language.id}
                      type="button"
                      aria-pressed={prefs.lang === language.id}
                      title={language.name}
                      onClick={() => setPref('lang', language.id)}
                    >
                      {language.short}
                      <span className="ds-sr-only">{language.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="ds-main" id="ds-main" tabIndex={-1}>
          {section !== 'overview' ? (
            <div className="ds-page-head">
              <h1 className="ds-page-title">{meta.label}</h1>
              <p className="ds-page-sub">{meta.subtitle}</p>
            </div>
          ) : null}

          <div className={`ds-specimen-grid ${gridClass}`}>
            {cells.map(({ version, lang }) => {
              const specimenProps = {
                section,
                version,
                theme: prefs.theme,
                lang,
                density: prefs.density,
                scale: prefs.scale,
                viewport: prefs.viewport,
              };
              const labelParts = [];
              if (showVersionLabels) labelParts.push(VERSION_NAMES[version]);
              if (showLangLabels) labelParts.push(LANGUAGE_NAMES[lang]);
              const ariaLabel = `${labelParts.length ? `${labelParts.join(' ')} ` : ''}${meta.label} preview`;

              return (
                <section
                  key={`${version}-${lang}`}
                  className={`ds-cell vp-${prefs.viewport}`}
                  data-version={version}
                  aria-label={ariaLabel}
                >
                  {showLabels ? (
                    <div className="ds-cell-head">
                      {showVersionLabels ? (
                        <span className={`ds-cell-tag ds-cell-tag--version is-${version}`}>
                          {VERSION_NAMES[version]}
                        </span>
                      ) : null}
                      {showLangLabels ? (
                        <span className="ds-cell-tag ds-cell-tag--lang" lang={lang}>
                          {lang === 'en' ? 'English' : 'ភាសាខ្មែរ'}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div
                    className={`specimen vp-${prefs.viewport}`}
                    data-version={version}
                    data-theme={prefs.theme}
                    data-lang={lang}
                    data-density={prefs.density}
                    lang={lang}
                    style={{ '--scale': String(prefs.scale) }}
                  >
                    {section === 'overview' ? (
                      <Overview {...specimenProps} onNavigate={navigate} />
                    ) : EXAMPLE_IDS.has(section) ? (
                      <Examples {...specimenProps} />
                    ) : (
                      <Library {...specimenProps} />
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
}
