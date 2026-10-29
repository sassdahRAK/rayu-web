'use client'

import { useState } from 'react'
import Link from 'next/link'
import Glyph from '../_home/Glyph'
import s from './download.module.css'

/**
 * /download — the installation page.
 *
 *  - CLI: OS-tabbed one-liners (shell script on macOS/Linux, PowerShell on
 *    Windows). npm still works and is listed as the fallback.
 *  - VS Code extension: the `vscode:extension/RayuCode.rayucode` protocol link
 *    opens the user's local VS Code with the extension ready to install in
 *    one click. Marketplace URL + `code --install-extension` as fallbacks.
 */

const VSCODE_PROTOCOL_URL = 'vscode:extension/RayuCode.rayucode'
const VSCODE_MARKETPLACE_URL =
  'https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode'
const VSCODE_CLI_COMMAND = 'code --install-extension RayuCode.rayucode'

const CLI_COMMANDS = {
  unix: 'curl -fsSL https://rayucode.com/install | bash',
  windows: 'irm https://rayucode.com/install.ps1 | iex',
  npm: 'npm install -g @rayu-dev/rayu-cli',
} as const

type Os = 'macos' | 'linux' | 'windows'

const OS_TABS: { id: Os; label: string; cmd: string; note: string; script: string }[] = [
  { id: 'macos', label: 'macOS', cmd: CLI_COMMANDS.unix, note: 'Run in Terminal. No sudo needed.', script: '/install.sh' },
  { id: 'linux', label: 'Linux', cmd: CLI_COMMANDS.unix, note: 'Any shell. Installs into ~/.rayu/bin, no sudo needed.', script: '/install.sh' },
  { id: 'windows', label: 'Windows', cmd: CLI_COMMANDS.windows, note: 'Windows PowerShell 5.1 or PowerShell 7. No administrator needed.', script: '/install.ps1' },
]

export default function DownloadPage() {
  const [os, setOs] = useState<Os>('macos')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopiedKey(key)
        setTimeout(() => setCopiedKey(null), 2200)
      },
      () => {},
    )
  }

  const tab = OS_TABS.find((t) => t.id === os) ?? OS_TABS[0]

  const cmd = (text: string, k: string, label: string) => (
    <span className="cmd">
      <span><span className="p">$</span> <code>{text}</code></span>
      <button className="copy" type="button" data-on={copiedKey === k} onClick={() => copy(text, k)} aria-label={label}>
        {copiedKey === k ? 'Copied' : 'Copy'}
      </button>
    </span>
  )

  return (
    <main className={s.page}>
      <div className="c">
        <header className={s.head}>
          <span className="label"><Glyph />Install</span>
          <h1 className="d-lg">Install Rayu Code in <em className="s">one</em> command.</h1>
          <p className="lead">
            The CLI runs in any terminal. The VS Code extension runs the same engine inside your editor. Install either one, or both.
          </p>
        </header>

        {/* CLI */}
        <section className={s.block} aria-labelledby="dl-cli">
          <div className={s.blockHead}>
            <div className={s.blockTitle}>
              <span className={s.icon} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 17l6-5-6-5M12 19h8" />
                </svg>
              </span>
              <div>
                <h2 className="t-md" id="dl-cli">Rayu CLI</h2>
                <p>rayu · macOS, Linux, Windows</p>
              </div>
            </div>
            <div className={s.seg} role="tablist" aria-label="Operating system">
              {OS_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`os-${t.id}`}
                  aria-selected={os === t.id}
                  aria-controls="os-panel"
                  onClick={() => {
                    setOs(t.id)
                    setCopiedKey(null)
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div id="os-panel" role="tabpanel" aria-labelledby={`os-${tab.id}`}>
            {cmd(tab.cmd, 'cli', 'Copy install command')}
            <div className={s.meta}>
              <span className="small"><span className={s.dotOk} aria-hidden="true" />{tab.note}</span>
              <a className="small" href={tab.script}>Read the script first</a>
            </div>
          </div>

          <p className="small" style={{ marginTop: 18 }}>
            Then open a new terminal and run <code>rayu</code>. npm still works (<code>{CLI_COMMANDS.npm}</code>) but depends on your Node and npm setup, so the script above is the recommended path.
          </p>
        </section>

        {/* VS Code */}
        <section className={s.block} aria-labelledby="dl-vscode">
          <div className={s.blockHead}>
            <div className={s.blockTitle}>
              <span className={s.icon} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 6.5L3 9v6l5.5 2.5M15.5 5L21 8v8l-5.5 3-5.5-2.5V7.5L15.5 5zM3 9l12.5-4M3 15l12.5 4" />
                </svg>
              </span>
              <div>
                <h2 className="t-md" id="dl-vscode">VS Code extension</h2>
                <p>RayuCode.rayucode · Marketplace</p>
              </div>
            </div>
            <span className="tag">VS Code 1.85+</span>
          </div>

          <p className={s.blockBody}>
            The full Rayu engine inside your editor: chat in editor tabs, a sidebar for sessions, providers and MCP servers, and every slash command the CLI has.
          </p>

          <div className={s.actions}>
            <a className="hbtn hbtn-primary" href={VSCODE_PROTOCOL_URL}>
              Install in VS Code <Glyph />
            </a>
            <a className="hbtn hbtn-white" href={VSCODE_MARKETPLACE_URL} target="_blank" rel="noopener noreferrer">
              View on Marketplace
            </a>
          </div>
          <p className="small" style={{ marginTop: 10 }}>Opens VS Code on your machine with the install prompt ready. Or from a terminal:</p>
          {cmd(VSCODE_CLI_COMMAND, 'vscode-cli', 'Copy VS Code install command')}
          <p className="small" style={{ marginTop: 14 }}>
            The extension signs in separately from the CLI. See the <Link href="/docs/17-vscode-extension" style={{ textDecoration: 'underline' }}>extension guide</Link>.
          </p>
        </section>

        {/* What's next */}
        <section className="sec" style={{ paddingTop: 100 }} aria-labelledby="dl-next">
          <div className="sec-head">
            <span className="label"><Glyph kind="cross" />What&rsquo;s next</span>
            <h2 className="d-lg" id="dl-next">Sign in, pick a model, <em className="s">start</em>.</h2>
          </div>
          <div className={s.next}>
            <article className={s.step}>
              <div className={s.stage}>
                <div className={s.mini} aria-hidden="true">
                  <div className={s.mh}><i /><i /><i /><span>Terminal</span></div>
                  <div className={s.mb}><span className={s.g}>$</span> rayu --version{'\n'}<span className={s.g}>✓</span> rayu installed</div>
                </div>
              </div>
              <div className={s.num}>01</div>
              <h3>Check the install</h3>
              <p>Open a new terminal and run <code>rayu --version</code>. The installer already ran it once before reporting success.</p>
              <Link className={`hbtn hbtn-text ${s.more}`} href="/docs/01-installation">Installation guide →</Link>
            </article>
            <article className={s.step}>
              <div className={s.stage}>
                <div className={s.mini} aria-hidden="true">
                  <div className={s.mh}><i /><i /><i /><span>rayucode.com/cli-login</span></div>
                  <div className={s.mb}>Signed in to Rayu as{'\n'}you@example.com.</div>
                </div>
              </div>
              <div className={s.num}>02</div>
              <h3>Sign in</h3>
              <p>Run <code>rayu</code> and choose Sign in. Your browser opens, you approve with Google, and the terminal finishes on its own. Or add your own keys with <code>/connect</code>.</p>
              <Link className={`hbtn hbtn-text ${s.more}`} href="/docs/02-quickstart">Quickstart →</Link>
            </article>
            <article className={s.step}>
              <div className={s.stage}>
                <div className={s.mini} aria-hidden="true">
                  <div className={s.mh}><i /><i /><i /><span>/model</span></div>
                  <div className={s.mb}>› /model{'\n'}  Type to filter…{'\n'}<span className={s.g}>✓</span> model switched</div>
                </div>
              </div>
              <div className={s.num}>03</div>
              <h3>Pick a model</h3>
              <p>Run <code>/model</code> to choose from the hosted catalog and your connected providers. Each hosted model has its own credit rate.</p>
              <Link className={`hbtn hbtn-text ${s.more}`} href="/models">Compare models →</Link>
            </article>
          </div>
          <p className={`small ${s.foot}`}>
            Prefer the browser? <a href="https://studio.rayucode.com">Try Rayu Studio</a>, then connect a CLI or VS Code session to it with <code>/web-bridge</code>.
          </p>
        </section>
      </div>
    </main>
  )
}
