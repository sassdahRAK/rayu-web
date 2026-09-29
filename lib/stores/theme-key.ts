/**
 * localStorage key under which the website persists the user's theme choice.
 *
 * Deliberately dependency-free: the server-rendered root layout
 * (app/layout.tsx) inlines a pre-paint script that reads this key, and it must
 * not drag nanostores or the log store (js-cookie) into the server bundle just
 * to get the string.
 */
export const kTheme = 'rayucode_theme';
