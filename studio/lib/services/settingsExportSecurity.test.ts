/**
 * The settings export must not be a credential channel.
 *
 * Two separate leaks lived here, both silent and both in a file the UI encourages the
 * user to download and share:
 *
 *   - `_raw.localStorage` dumped EVERY key, including `rayu_session` — the access
 *     token AND the long-lived refresh token. That is account takeover from a
 *     "back up my settings" file, not a settings disclosure.
 *   - `providers.apiKeys` carried the user's Rayu API key and every BYO provider key.
 *
 * These tests run the real `exportSettings()` against a fake browser, so they fail on
 * behaviour rather than on wording.
 */

jest.mock('next-auth/react', () => ({ useSession: () => ({ data: null, status: 'unauthenticated' }) }));

// The service imports the chat DB, which pulls in IndexedDB-only code paths.
jest.mock('~/lib/persistence', () => ({ db: undefined, getAllChats: jest.fn(async () => []) }));
jest.mock('~/lib/persistence/db', () => ({ getAllChats: jest.fn(async () => []), deleteChat: jest.fn() }));

/** Cookie jar shared with the js-cookie mock below. */
const cookieJar: Record<string, string> = {};

jest.mock('js-cookie', () => ({
  __esModule: true,
  default: {
    get: (name?: string) => (name === undefined ? { ...cookieJar } : cookieJar[name]),
    set: (name: string, value: string) => {
      cookieJar[name] = value;
    },
    remove: (name: string) => {
      delete cookieJar[name];
    },
  },
}));

import { ImportExportService } from '~/lib/services/importExportService';

/** The two credentials that must never reach an exported file. */
const SESSION_JSON = JSON.stringify({
  accessToken: 'ACCESS_TOKEN_SENTINEL',
  refreshToken: 'REFRESH_TOKEN_SENTINEL',
  expiresAt: Date.now() + 3_600_000,
  user: { id: 1, email: 'a@b.c', displayName: 'A', avatarUrl: null, role: 'user' },
});
const API_KEYS_JSON = JSON.stringify({ 'Rayu API Key': 'rayu_sk_live_SENTINEL', Anthropic: 'sk-ant-SENTINEL' });

function installBrowser(): void {
  const store: Record<string, string> = {
    rayu_session: SESSION_JSON,
    rayucode_user_profile: JSON.stringify({ username: 'a' }),
    provider_settings: JSON.stringify({ Rayu: { settings: { enabled: true } } }),
    theme: '"dark"',
  };

  const localStorageMock = {
    get length() {
      return Object.keys(store).length;
    },
    key: (i: number) => Object.keys(store)[i] ?? null,
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => {
      store[k] = v;
    },
    removeItem: (k: string) => {
      delete store[k];
    },
    clear: () => {
      for (const k of Object.keys(store)) {
        delete store[k];
      }
    },
  };

  Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, configurable: true });

  for (const k of Object.keys(cookieJar)) {
    delete cookieJar[k];
  }

  cookieJar.apiKeys = API_KEYS_JSON;
  cookieJar.selectedModel = 'some-model';
  cookieJar.selectedProvider = 'Rayu';
}

/** Every string anywhere in the exported object graph. */
function serialize(value: unknown): string {
  return JSON.stringify(value);
}

beforeEach(installBrowser);

describe('exportSettings() by default', () => {
  it('does not contain the session access or refresh token', async () => {
    const settings = await ImportExportService.exportSettings();
    const out = serialize(settings);

    // The whole graph is searched, not just the key we expect it under: the leak was
    // via _raw.localStorage, a place nobody thought to look.
    expect(out).not.toContain('ACCESS_TOKEN_SENTINEL');
    expect(out).not.toContain('REFRESH_TOKEN_SENTINEL');

    /*
     * The session ENTRY must be gone from the dump. `_meta.excludedForSecurity` names
     * the key on purpose, so matching the raw string across the whole document would
     * flag the very notice that documents the fix.
     */
    expect(Object.keys(settings._raw.localStorage)).not.toContain('rayu_session');
    expect(serialize(settings._raw)).not.toContain('rayu_session');
  });

  it('does not contain any provider API key', async () => {
    const out = serialize(await ImportExportService.exportSettings());

    expect(out).not.toContain('rayu_sk_live_SENTINEL');
    expect(out).not.toContain('sk-ant-SENTINEL');
  });

  it('omits providers.apiKeys entirely rather than setting it to undefined', async () => {
    /*
     * importSettings() tests `if (data.providers[key])`, so a present-but-undefined
     * property would still be skipped — but an absent one is honest about the file not
     * carrying keys, and survives the JSON round trip the download performs.
     */
    const settings = await ImportExportService.exportSettings();
    expect('apiKeys' in settings.providers).toBe(false);
  });

  it('still exports the settings a backup is actually for', async () => {
    // The fix must not turn the feature into an empty file.
    const settings = await ImportExportService.exportSettings();

    expect(settings.core.rayucode_user_profile).toEqual({ username: 'a' });
    expect(settings.providers.provider_settings).toEqual({ Rayu: { settings: { enabled: true } } });
    expect(settings.providers.selectedProvider).toBe('Rayu');
    expect(settings._raw.localStorage.provider_settings).toBeDefined();
  });

  it('records what it left out, so a failed restore is self-explaining', async () => {
    const settings = await ImportExportService.exportSettings();

    expect(settings._meta.excludedForSecurity).toEqual(
      expect.arrayContaining([expect.stringContaining('rayu_session'), expect.stringContaining('apiKeys')]),
    );
  });

  it('strips the apiKeys cookie from the raw cookie dump', async () => {
    const settings = await ImportExportService.exportSettings();

    expect(settings._raw.cookies.apiKeys).toBeUndefined();
    // Non-secret cookies must survive, or the raw block loses its purpose.
    expect(settings._raw.cookies.selectedModel).toBe('some-model');
  });
});

describe('exportSettings({ includeSecrets: true }) — the in-memory undo snapshot', () => {
  it('carries the provider keys, so undoing an import restores them', async () => {
    /*
     * Undo replays this snapshot through importSettings(). Without the keys, undoing an
     * import would leave the IMPORTED keys in place instead of the user's own — a
     * destructive operation that cannot be taken back.
     */
    const settings = await ImportExportService.exportSettings({ includeSecrets: true });
    expect(settings.providers.apiKeys).toBe(API_KEYS_JSON);
  });

  it('still refuses to carry the session tokens', async () => {
    // Opting into provider keys must not opt into the session. Nothing restores a
    // session from a settings file, so there is no reason for it to ever be present.
    const out = serialize(await ImportExportService.exportSettings({ includeSecrets: true }));

    expect(out).not.toContain('ACCESS_TOKEN_SENTINEL');
    expect(out).not.toContain('REFRESH_TOKEN_SENTINEL');
  });

  it('round-trips through importSettings so undo actually works', async () => {
    const snapshot = await ImportExportService.exportSettings({ includeSecrets: true });

    // Simulate the destructive step the undo is meant to reverse.
    cookieJar.apiKeys = JSON.stringify({ Anthropic: 'sk-ant-IMPOSTOR' });

    await ImportExportService.importSettings(snapshot);

    expect(cookieJar.apiKeys).toBe(API_KEYS_JSON);
  });
});

describe('only the undo snapshots opt in', () => {
  const fs = require('node:fs') as typeof import('node:fs');
  const path = require('node:path') as typeof import('node:path');
  const src = fs.readFileSync(
    // __dirname is studio/lib/services, so hooks is one level up.
    path.join(__dirname, '..', 'hooks', 'useDataOperations.ts'),
    'utf8',
  );

  it('every includeSecrets caller is an in-memory undo snapshot', () => {
    const calls = src.match(/exportSettings\(\{ includeSecrets: true \}\)/g) ?? [];

    // import-settings and reset-settings. A third would need justifying.
    expect(calls).toHaveLength(2);

    for (const m of src.matchAll(/exportSettings\(\{ includeSecrets: true \}\);\s*\n\s*setLastOperation\(/g)) {
      expect(m[0]).toContain('setLastOperation');
    }

    // Both opt-in call sites must feed setLastOperation and nothing else.
    expect(src.match(/exportSettings\(\{ includeSecrets: true \}\);\s*\n\s*setLastOperation\(/g)).toHaveLength(2);
  });

  it('the downloaded exports take no options', () => {
    // These are the two paths that write a file to disk.
    expect(src).toMatch(/const settingsData = await ImportExportService\.exportSettings\(\);/);
    expect(src).toMatch(/const allSettings = await ImportExportService\.exportSettings\(\);/);
  });

  it('tells the user the keys are not in the file', () => {
    // Otherwise the omission only surfaces later, as a restore that lost the keys.
    expect(src).toContain('API keys are not included');
  });

  it('no longer names downloads after bolt', () => {
    expect(src).not.toMatch(/download = ['"`]bolt-/);
    expect(src).toContain('rayucode-settings.json');
  });
});

describe('the capability removed from the settings export is reachable elsewhere', () => {
  const fs = require('node:fs') as typeof import('node:fs');
  const path = require('node:path') as typeof import('node:path');
  const dataTab = fs.readFileSync(
    path.join(__dirname, '..', '..', 'components', '@settings', 'tabs', 'data', 'DataTab.tsx'),
    'utf8',
  );

  /*
   * `handleExportAPIKeys` existed in the hook but had NO caller, so before this the
   * settings export was the only way to get keys out of the browser. Dropping them from
   * it without wiring this up would have silently removed the ability to back up keys —
   * and made the export file's own "export them separately" note untrue.
   */
  it('DataTab renders an Export API Keys action', () => {
    expect(dataTab).toContain('handleExportAPIKeys');
    expect(dataTab).toContain('Export API Keys');
  });

  it('binds it to a button rather than only importing it', () => {
    expect(dataTab).toMatch(/onClick=\{handleExportAPIKeys\}/);
  });

  it('tells the user the file is a secret and is not in the settings export', () => {
    expect(dataTab).toMatch(/not included in the\s*\n?\s*settings export/);
  });
});
