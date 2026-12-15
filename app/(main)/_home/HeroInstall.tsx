'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, SquareTerminal } from 'lucide-react'
import { CLI_INSTALL_OPTIONS } from '@/lib/cliInstallers'
import { detectOs, INSTALL_OS_LABEL, INSTALL_OS_ORDER, isInstallOs, type InstallOs } from '@/lib/installOs'

export default function HeroInstall() {
  const [os, setOs] = useState<InstallOs | null>(null)

  useEffect(() => {
    const ua = navigator.userAgent
    const handheld = /android|iphone|ipad|mobile|cros/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    if (!handheld) setOs(detectOs(ua))
  }, [])

  return (
    <div>
      <div className="discovery-install">
        <select aria-label="Installation platform" value={os ?? ''} onChange={(event) => {
          if (isInstallOs(event.target.value)) setOs(event.target.value)
        }}>
          <option value="" disabled>Choose OS</option>
          {INSTALL_OS_ORDER.map((item) => <option key={item} value={item}>{INSTALL_OS_LABEL[item]}</option>)}
        </select>
        <InstallCommand key={os ?? 'unknown'} os={os} />
      </div>
    </div>
  )
}

function InstallCommand({ os }: { os: InstallOs | null }) {
  const [result, setResult] = useState<'copied' | 'manual' | null>(null)
  const commandText = useRef<HTMLElement>(null)
  const command = os ? CLI_INSTALL_OPTIONS.v3[os].cmd : ''
  const shell = os === 'windows' ? 'PowerShell' : 'Terminal'

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setResult('copied')
    } catch {
      const selection = window.getSelection()
      if (selection && commandText.current) {
        const range = document.createRange()
        range.selectNodeContents(commandText.current)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      setResult('manual')
    }
  }

  return (
    <>
      <code className="install-command" ref={commandText}>
        {command || 'Choose your computer’s operating system'}
      </code>
      <button type="button" disabled={!os} onClick={copy}>Get Start</button>
      <div className="install-feedback" role="status">
        {result === 'copied' && (
          <div className="install-instruction">
            <SquareTerminal size={32} aria-hidden="true" />
            <div><strong><Check size={16} aria-hidden="true" /> Command copied</strong>
              <p>Open {shell}, paste the command, and press Enter to install Rayu.</p>
            </div>
          </div>
        )}
        {result === 'manual' && <p>Copy the selected command, then paste it into {shell} and press Enter.</p>}
      </div>
    </>
  )
}
