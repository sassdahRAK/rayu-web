'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, SquareTerminal } from 'lucide-react'
import { CLI_INSTALL_OPTIONS } from '@/lib/cliInstallers'
import { detectOs, INSTALL_OS_LABEL, INSTALL_OS_ORDER, isInstallOs, type InstallOs } from '@/lib/installOs'
import { useRelayLang } from '../components/relayLang'

export default function HeroInstall() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [os, setOs] = useState<InstallOs | null>(null)

  useEffect(() => {
    const ua = navigator.userAgent
    const handheld = /android|iphone|ipad|mobile|cros/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    if (!handheld) setOs(detectOs(ua))
  }, [])

  return (
    <div className="install">
      <div className="install-bar">
        <span className="install-os">
          <select
            aria-label={km ? 'វេទិកាដំឡើង' : 'Installation platform'}
            value={os ?? ''}
            onChange={(event) => {
              if (isInstallOs(event.target.value)) setOs(event.target.value)
            }}
          >
            <option value="" disabled>{km ? 'ជ្រើសប្រព័ន្ធប្រតិបត្តិការ' : 'Choose OS'}</option>
            {INSTALL_OS_ORDER.map((item) => (
              <option key={item} value={item}>{INSTALL_OS_LABEL[item]}</option>
            ))}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </span>
        <InstallCommand key={os ?? 'unknown'} os={os} km={km} />
      </div>
    </div>
  )
}

function InstallCommand({ os, km }: { os: InstallOs | null; km: boolean }) {
  const [result, setResult] = useState<'copied' | 'manual' | null>(null)
  const commandText = useRef<HTMLElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const command = os ? CLI_INSTALL_OPTIONS.v3[os].cmd : ''
  const shell = os === 'windows' ? 'PowerShell' : 'Terminal'

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setResult('copied')
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setResult(null), 2200)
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
      <code className="install-cmd" ref={commandText}>
        {command || (km ? 'ជ្រើសប្រព័ន្ធប្រតិបត្តិការរបស់កុំព្យូទ័រអ្នក' : 'Choose your computer’s operating system')}
      </code>
      <button type="button" className="install-copy" disabled={!os} onClick={copy}>
        {result === 'copied'
          ? <Check size={14} aria-hidden="true" />
          : <Copy size={14} aria-hidden="true" />}
        {result === 'copied' ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}
      </button>
      <div className="install-feedback" role="status">
        {result === 'copied' && (
          <div className="install-note">
            <SquareTerminal size={20} aria-hidden="true" />
            <div>
              <strong><Check size={14} aria-hidden="true" /> {km ? 'បានចម្លងពាក្យបញ្ជា' : 'Command copied'}</strong>
              <p>{km ? `បើក ${shell} បិទភ្ជាប់ពាក្យបញ្ជា ហើយចុច Enter ដើម្បីដំឡើង Rayu។` : `Open ${shell}, paste the command, and press Enter to install Rayu.`}</p>
            </div>
          </div>
        )}
        {result === 'manual' && (
          <p className="install-manual">
            {km ? `ពាក្យបញ្ជាត្រូវបានជ្រើសរើស។ សូមចម្លងវា បន្ទាប់មកបិទភ្ជាប់ក្នុង ${shell} ហើយចុច Enter។` : `The command is selected. Copy it, then paste it into ${shell} and press Enter.`}
          </p>
        )}
      </div>
    </>
  )
}
