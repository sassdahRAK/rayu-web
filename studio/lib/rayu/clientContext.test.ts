/**
 * Unit tests for the X-Rayu-Client-* header helpers.
 *
 * The jest transformer (jest/import-meta-transform.cjs) injects
 * VITE_APP_VERSION = '0.0.0-test', so STUDIO_APP_VERSION is deterministic here.
 */

import { STUDIO_APP_VERSION, getViewport, getClientContextHeaders } from './clientContext';

describe('STUDIO_APP_VERSION', () => {
  it('reads the build-time injected VITE_APP_VERSION', () => {
    // The jest transformer hard-codes '0.0.0-test' for VITE_APP_VERSION.
    expect(STUDIO_APP_VERSION).toBe('0.0.0-test');
  });
});

describe('getViewport', () => {
  it('returns empty string in a non-browser (SSR / Node) context', () => {
    // testEnvironment is 'node', so window is not defined.
    expect(getViewport()).toBe('');
  });

  it('returns WxH when window is present', () => {
    Object.defineProperty(global, 'window', {
      value: { innerWidth: 1920, innerHeight: 1080 },
      writable: true,
      configurable: true,
    });
    try {
      expect(getViewport()).toBe('1920x1080');
    } finally {
      // Restore to undefined so subsequent tests stay in Node mode.
      Object.defineProperty(global, 'window', {
        value: undefined,
        writable: true,
        configurable: true,
      });
    }
  });
});

describe('getClientContextHeaders', () => {
  it('returns all three X-Rayu-Client-* keys', () => {
    const headers = getClientContextHeaders();
    expect(Object.keys(headers)).toEqual(
      expect.arrayContaining([
        'X-Rayu-Client-Platform',
        'X-Rayu-Client-App-Version',
        'X-Rayu-Client-Viewport',
      ]),
    );
  });

  it('platform is always "web"', () => {
    expect(getClientContextHeaders()['X-Rayu-Client-Platform']).toBe('web');
  });

  it('app version matches STUDIO_APP_VERSION', () => {
    expect(getClientContextHeaders()['X-Rayu-Client-App-Version']).toBe(STUDIO_APP_VERSION);
  });

  it('viewport is a string (empty in node env)', () => {
    expect(typeof getClientContextHeaders()['X-Rayu-Client-Viewport']).toBe('string');
  });
});
