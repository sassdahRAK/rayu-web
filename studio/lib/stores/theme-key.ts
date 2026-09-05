/**
 * localStorage key under which the studio persists the user's theme choice.
 *
 * Deliberately dependency-free: the server-rendered root layout
 * (app/layout.tsx) inlines a pre-paint script that reads this key, and it must
 * not drag nanostores or the log store (js-cookie) into the server bundle just
 * to get the string. lib/stores/theme.ts re-exports it so every consumer
 * agrees on a single source of truth.
 */
export const kTheme = 'rayucode_theme';
