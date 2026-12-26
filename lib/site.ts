/**
 * Who RayuCode is, in one place. The structured data, /llms.txt and /faq read it
 * from here, so search engines and AI assistants get one answer everywhere.
 *
 * Only facts that were checked belong here. Prices, credits and models are not
 * among them: they are live, see `publicFacts.ts`.
 */

export const SITE_URL = 'https://rayucode.com'

/** The name to use. The others are how people write it. */
export const PRODUCT_NAME = 'RayuCode'
export const PRODUCT_ALIASES = ['Rayu Code', 'Rayu'] as const

/** One sentence that says what it is. An assistant can quote it as it stands. */
export const PRODUCT_SUMMARY =
  'RayuCode is an AI coding agent for your terminal, desktop app and VS Code. It reads your project, edits files and runs commands, and you choose an AI model for each job on one credit balance.'

export const OG_IMAGE = {
  url: '/og-image.png',
  width: 1200,
  height: 630,
  alt: 'RayuCode, an AI coding agent for the terminal, desktop and VS Code',
} as const

export const LINKS = {
  engineSource: 'https://github.com/Choeng-Rayu/rayucode-v2',
  appSource: 'https://github.com/Choeng-Rayu/rayucode-app',
  docsSource: 'https://github.com/Rayu-Code/RayuCode-Docs',
  marketplace: 'https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode',
  community: 'https://t.me/rayu_code',
  support: 'https://t.me/rayucode',
  x: 'https://x.com/RayuCode',
  tiktok: 'https://www.tiktok.com/@rayucode.com',
  gateway: 'https://gateway.rayucode.com',
} as const

/** Profiles that are RayuCode's own. Each one was opened on 27 December 2026. */
export const SAME_AS = [
  LINKS.engineSource,
  LINKS.appSource,
  'https://github.com/Rayu-Code',
  LINKS.marketplace,
  LINKS.community,
  LINKS.x,
  LINKS.tiktok,
] as const

export const PLATFORMS = 'macOS, Linux, Windows'

export const FEATURES = [
  'Works in the terminal, as a desktop app and in VS Code, with the same chats everywhere',
  'Edits files, runs commands and shows every change',
  'A different AI model for each job, on one credit balance',
  'Several subagents at the same time',
  'MCP servers, skills and hooks',
  'Runs without a screen in scripts and CI',
  'Khmer text in the terminal, with its own font',
] as const
