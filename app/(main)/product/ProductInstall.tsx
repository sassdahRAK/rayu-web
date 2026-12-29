'use client'

import { Download, ExternalLink } from 'lucide-react'
import { INSTALL_OS_LABEL, INSTALL_OS_ORDER, type InstallOs } from '@/lib/installOs'
import { PRODUCTS, promptFor, shellLabel } from '@/lib/installProducts'
import { useInstallOs } from '@/lib/useInstallOs'
import { useRelayLang } from '../components/relayLang'
import { ActionLink, Code, CommandBar } from './ProductUI'
import { CopyButton } from './ProductCopy'
import {
  CLI_INSTALL_NOTE_KM,
  DESKTOP_INSTALL_NOTE_KM,
  productBadgeKm,
} from './productTextKm'
import s from './product.module.css'

type PickerOs = InstallOs | 'unknown'

function OsPicker({
  os,
  onSelect,
}: {
  os: PickerOs
  onSelect: (next: InstallOs) => void
}) {
  const [lang] = useRelayLang()
  return (
    <div
      className={s.osPicker}
      role="group"
      aria-label={lang === 'km' ? 'ប្រព័ន្ធប្រតិបត្តិការ' : 'Operating system'}
    >
      {INSTALL_OS_ORDER.map((id) => (
        <button
          key={id}
          type="button"
          className={s.osBtn}
          aria-pressed={os === id}
          onClick={() => onSelect(id)}
        >
          {INSTALL_OS_LABEL[id]}
        </button>
      ))}
    </div>
  )
}

/** /product/cli — install command, OS note and links, driven by the catalog. */
export function CliInstallPanel() {
  const { os, setOs } = useInstallOs()
  const [lang] = useRelayLang()
  const km = lang === 'km'
  // First paint is SSR-safe ("unknown"): show the catalog's documented default
  // while the picker stays in a neutral, unpressed state until detection lands.
  const currentOs: InstallOs = os === 'unknown' ? 'macos' : os
  const entry = PRODUCTS.cli.channels.v3
  const opt = entry.options[currentOs]
  const meta = entry.meta

  return (
    <div className={s.installPanel}>
      <div className={s.installHead}>
        <div className={s.installHeadline}>
          <p className={s.overline}>{km ? 'ដំឡើង Rayu CLI' : 'Install Rayu CLI'}</p>
          <div className={s.badgeRow}>
            <span className={s.badge}>{km ? productBadgeKm(meta.badge) : meta.badge}</span>
            <span className={s.versionChip}>v{meta.version}</span>
            <span className={s.tag}>{PRODUCTS.cli.platforms}</span>
          </div>
        </div>
        <OsPicker os={os} onSelect={setOs} />
      </div>

      <CommandBar
        command={opt.cmd}
        targetId={`cli-install-${opt.os}`}
        label={`Rayu CLI ${opt.label} install command`}
        labelKm={`ពាក្យបញ្ជាដំឡើង Rayu CLI ${opt.label}`}
        prompt={promptFor(currentOs)}
      />

      <p className={s.installNote}>
        {km ? CLI_INSTALL_NOTE_KM[currentOs] : opt.note}
      </p>

      <dl className={s.installFacts}>
        <div>
          <dt>Shell</dt>
          <dd>{shellLabel(currentOs)}</dd>
        </div>
        <div>
          <dt>{km ? 'ថតដំឡើង' : 'Install dir'}</dt>
          <dd>
            <Code>{opt.installDir}</Code>
          </dd>
        </div>
        <div>
          <dt>{km ? 'ស្គ្រីប' : 'Script'}</dt>
          <dd>
            <Code>{opt.scriptPath}</Code>
          </dd>
        </div>
      </dl>

      <div className={s.linkRow}>
        <ActionLink href="/download#cli" variant="text">
          {km ? 'ទំព័រទាញយកពេញលេញ' : 'Full download page'}
        </ActionLink>
        <ActionLink href="/docs/01-installation" variant="text">
          {km ? 'មគ្គុទ្ទេសក៍ដំឡើង' : 'Installation guide'}
        </ActionLink>
      </div>
    </div>
  )
}

/** /product/desktop — OS picker, command, formats, script link and uninstall. */
export function DesktopInstallPanel({ showVersion }: { showVersion: boolean }) {
  const { os, setOs } = useInstallOs()
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const currentOs: InstallOs = os === 'unknown' ? 'macos' : os
  const product = PRODUCTS.desktop
  const opt = product.byOs[currentOs]

  return (
    <div className={s.installPanel}>
      <div className={s.installHead}>
        <div className={s.installHeadline}>
          <p className={s.overline}>
            {km ? 'ដំឡើង RayuCode Desktop' : 'Install RayuCode Desktop'}
          </p>
          <div className={s.badgeRow}>
            {showVersion ? (
              <span className={s.versionChip}>v{product.version}</span>
            ) : (
              <span className={s.tag}>
                {km
                  ? 'ពិនិត្យទំព័រទាញយកសម្រាប់ភាពអាចប្រើបានបច្ចុប្បន្ន'
                  : 'Check the download page for current availability'}
              </span>
            )}
            <span className={s.tag}>{product.platforms}</span>
          </div>
        </div>
        <OsPicker os={os} onSelect={setOs} />
      </div>

      <CommandBar
        command={opt.cmd}
        targetId={`desktop-install-${opt.os}`}
        label={`RayuCode Desktop ${opt.label} install command`}
        labelKm={`ពាក្យបញ្ជាដំឡើង RayuCode Desktop ${opt.label}`}
        prompt={promptFor(currentOs)}
      />

      <p className={s.installNote}>
        {km ? DESKTOP_INSTALL_NOTE_KM[currentOs] : opt.note}
      </p>

      <dl className={s.installFacts}>
        <div>
          <dt>{km ? 'ទម្រង់ឯកសារ' : 'Formats'}</dt>
          <dd>{opt.formats}</dd>
        </div>
        <div>
          <dt>{km ? 'ស្គ្រីបដំឡើង' : 'Installer script'}</dt>
          <dd>
            <a className={s.inlineLink} href={opt.scriptPath}>
              {km ? `មើល ${opt.scriptLabel}` : `View ${opt.scriptLabel}`}
            </a>
          </dd>
        </div>
      </dl>

      <div className={s.linkRow}>
        <ActionLink href={product.releasesUrl} variant="text" external>
          {km ? 'ឯកសារដំឡើងទាំងអស់នៅ GitHub Releases' : 'All installers on GitHub Releases'}
        </ActionLink>
        <ActionLink href="/download#desktop" variant="text">
          {km ? 'ជំហានដំឡើងមានការណែនាំ' : 'Guided install steps'}
        </ActionLink>
        <ActionLink href="/docs/08-desktop-app" variant="text">
          {km ? 'មគ្គុទ្ទេសក៍ Desktop' : 'Desktop guide'}
        </ActionLink>
      </div>

      <details className={s.details}>
        <summary className={s.detailsSummary}>
          {km ? 'លុបការដំឡើង' : 'Uninstall'}
        </summary>
        <div className={s.detailsBody}>
          {currentOs === 'windows' ? (
            <p className={s.p}>{opt.uninstallCmd}</p>
          ) : (
            <CommandBar
              command={opt.uninstallCmd}
              targetId={`desktop-uninstall-${opt.os}`}
              label={`RayuCode Desktop ${opt.label} uninstall command`}
              labelKm={`ពាក្យបញ្ជាលុបការដំឡើង RayuCode Desktop ${opt.label}`}
              prompt={promptFor(currentOs)}
            />
          )}
        </div>
      </details>
    </div>
  )
}

/** /product/vscode — extension card with Marketplace/URI install and copy chips. */
export function VscodeInstallPanel() {
  const product = PRODUCTS.vscode
  const [lang] = useRelayLang()
  const km = lang === 'km'
  // The extension id lives in the catalog's protocol URL — never retyped here.
  const extensionId = product.protocolUrl.replace(/^vscode:extension\//, '')

  return (
    <div className={s.installPanel}>
      <div className={s.installHead}>
        <div className={s.installHeadline}>
          <p className={s.overline}>
            {km ? 'ដំឡើងផ្នែកបន្ថែម VS Code' : 'Install the VS Code extension'}
          </p>
          <div className={s.badgeRow}>
            <span className={s.versionChip}>{product.requirement}</span>
            <span className={s.tag}>{product.platforms}</span>
          </div>
        </div>
      </div>

      <div className={s.extRow}>
        <span className={s.extLabel}>{km ? 'ID នៅ Marketplace' : 'Marketplace id'}</span>
        <Code>{extensionId}</Code>
        <CopyButton
          text={extensionId}
          label="VS Code extension id"
          labelKm="ID ផ្នែកបន្ថែម VS Code"
        />
      </div>

      <div className={s.actionsRow}>
        <ActionLink
          href={product.protocolUrl}
          variant="primary"
          icon={<Download size={18} strokeWidth={2} aria-hidden="true" />}
        >
          {km ? 'ដំឡើងក្នុង VS Code' : 'Install in VS Code'}
        </ActionLink>
        <ActionLink
          href={product.marketplaceUrl}
          variant="secondary"
          external
          icon={<ExternalLink size={16} strokeWidth={1.8} aria-hidden="true" />}
        >
          {km ? 'មើលនៅ Marketplace' : 'View on Marketplace'}
        </ActionLink>
      </div>

      <p className={s.divider}>
        <span>{km ? 'ឬដំណើរការវាពី terminal' : 'or run it from a terminal'}</span>
      </p>

      <CommandBar
        command={product.installCommand}
        targetId="vscode-install-command"
        label="VS Code terminal install command"
        labelKm="ពាក្យបញ្ជាដំឡើង VS Code តាម terminal"
        prompt="$ "
      />

      <p className={s.installNote}>
        {km ? (
          <>
            ផ្នែកបន្ថែមនេះត្រូវការកន្លែងការងារមូលដ្ឋានដែលអាចទុកចិត្តបាន។{' '}
            <Code>untrustedWorkspaces</Code> និង <Code>virtualWorkspaces</Code> ត្រូវបានបិទ
            ដើម្បីសុវត្ថិភាពឧបករណ៍។
          </>
        ) : (
          <>
            The extension needs a trusted local workspace; <Code>untrustedWorkspaces</Code> and{' '}
            <Code>virtualWorkspaces</Code> are disabled for tool safety.
          </>
        )}
      </p>

      <div className={s.linkRow}>
        <ActionLink href="/download#vscode" variant="text">
          {km ? 'ជម្រើសដំឡើងបន្ថែម' : 'More install options'}
        </ActionLink>
        <ActionLink href={product.docsPath} variant="text">
          {km ? 'មគ្គុទ្ទេសក៍ផ្នែកបន្ថែម' : 'Extension guide'}
        </ActionLink>
      </div>
    </div>
  )
}
