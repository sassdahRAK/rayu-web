/**
 * Server-only map of the reviewed Khmer article markdown. Each ./km/<slug>.json
 * holds one JSON string. Never import this module from a Client Component —
 * the article page passes only the current slug to DocsRenderer.
 */
import d0 from './km/01-installation.json'
import d1 from './km/02-quickstart.json'
import d2 from './km/03-providers.json'
import d3 from './km/04-models.json'
import d4 from './km/05-configuration.json'
import d5 from './km/06-cli-reference.json'
import d6 from './km/07-slash-commands.json'
import d7 from './km/08-desktop-app.json'
import d8 from './km/09-telemetry-and-privacy.json'
import d9 from './km/10-troubleshooting.json'
import d10 from './km/11-remote-ssh-and-bridges.json'
import d11 from './km/15-api-keys.json'
import d12 from './km/16-telegram.json'
import d13 from './km/17-vscode-extension.json'
import d14 from './km/18-subscription-plans.json'
import d15 from './km/19-credits-and-limits.json'
import d16 from './km/20-how-token-credit-charge.json'
import d17 from './km/21-policies.json'
import d18 from './km/22-keyboard-and-input.json'
import d19 from './km/23-permissions-and-plan-mode.json'
import d20 from './km/24-sessions-and-checkpoints.json'
import d21 from './km/25-memory-and-project-instructions.json'
import d22 from './km/26-skills-and-plugins.json'
import d23 from './km/27-mcp.json'
import d24 from './km/28-subagents-and-orchestrator.json'
import d25 from './km/29-hooks.json'
import d26 from './km/30-headless-and-ci.json'
import d27 from './km/31-ide-and-terminals.json'
import d28 from './km/32-media-generation.json'
import d29 from './km/33-audio-api.json'

export const KHMER_DOCS: Record<string, string> = {
  '01-installation': d0,
  '02-quickstart': d1,
  '03-providers': d2,
  '04-models': d3,
  '05-configuration': d4,
  '06-cli-reference': d5,
  '07-slash-commands': d6,
  '08-desktop-app': d7,
  '09-telemetry-and-privacy': d8,
  '10-troubleshooting': d9,
  '11-remote-ssh-and-bridges': d10,
  '15-api-keys': d11,
  '16-telegram': d12,
  '17-vscode-extension': d13,
  '18-subscription-plans': d14,
  '19-credits-and-limits': d15,
  '20-how-token-credit-charge': d16,
  '21-policies': d17,
  '22-keyboard-and-input': d18,
  '23-permissions-and-plan-mode': d19,
  '24-sessions-and-checkpoints': d20,
  '25-memory-and-project-instructions': d21,
  '26-skills-and-plugins': d22,
  '27-mcp': d23,
  '28-subagents-and-orchestrator': d24,
  '29-hooks': d25,
  '30-headless-and-ci': d26,
  '31-ide-and-terminals': d27,
  '32-media-generation': d28,
  '33-audio-api': d29,
}

export function getKhmerDoc(slug: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(KHMER_DOCS, slug) ? KHMER_DOCS[slug] : undefined
}
