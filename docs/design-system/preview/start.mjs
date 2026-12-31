#!/usr/bin/env node
// Standalone preview server. Copies only the preview app, its config and the
// brand assets into a throwaway Next.js project, symlinks the repo's
// node_modules, and runs `next dev --webpack` on loopback. The source app is
// re-copied on save so edits go live; the repository itself is never written.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HOST = '127.0.0.1'
const PORT = Number(process.env.RAYU_DS_PREVIEW_PORT) || 3219
const previewDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(previewDir, '../../..')
const nextBin = path.join(repoRoot, 'node_modules/next/dist/bin/next')
const sourceApp = path.join(previewDir, 'app')
const workDir = fs.mkdtempSync(
  path.join(process.env.RAYU_SCRATCH_DIR || os.tmpdir(), 'rayu-ds-preview-'),
)

// Never copy dotfiles (.env*, .git, .DS_Store, .next) or nested dependencies.
const copyOptions = {
  recursive: true,
  filter: (source) => {
    const name = path.basename(source)
    return name !== 'node_modules' && !name.startsWith('.')
  },
}

fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(workDir, 'node_modules'), 'dir')
fs.writeFileSync(path.join(workDir, 'package.json'), '{"name":"rayu-ds-preview","private":true}\n')
fs.copyFileSync(path.join(previewDir, 'next.config.mjs'), path.join(workDir, 'next.config.mjs'))
fs.cpSync(sourceApp, path.join(workDir, 'app'), copyOptions)
fs.mkdirSync(path.join(workDir, 'public'))
fs.cpSync(path.join(repoRoot, 'public/brand'), path.join(workDir, 'public/brand'), copyOptions)
for (const file of ['rayu-fox.png', 'rayu-mascot.png']) {
  fs.copyFileSync(path.join(repoRoot, 'public', file), path.join(workDir, 'public', file))
}

const targetApp = path.join(workDir, 'app')
const copyApp = () => fs.cpSync(sourceApp, targetApp, copyOptions)
let debounce
fs.watch(sourceApp, { recursive: true }, () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => {
    try {
      copyApp()
    } catch (error) {
      console.warn(`[ds-preview] copy failed: ${error.message}`)
    }
  }, 120)
})

const child = spawn(
  process.execPath,
  [nextBin, 'dev', '--webpack', '--hostname', HOST, '--port', String(PORT)],
  {
    cwd: workDir,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'development', NEXT_TELEMETRY_DISABLED: '1' },
  },
)

const cleanup = () => {
  if (!path.basename(workDir).startsWith('rayu-ds-preview-')) return
  try {
    fs.rmSync(workDir, { recursive: true, force: true })
  } catch (error) {
    console.warn(`[ds-preview] cleanup failed: ${error.message}`)
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal))
}
child.on('error', (error) => {
  console.error(`[ds-preview] ${error.message}`)
  cleanup()
  process.exit(1)
})
child.on('exit', (code) => {
  cleanup()
  process.exit(code ?? 0)
})

console.log(`[ds-preview] ${HOST}:${PORT} serving ${previewDir} from ${workDir}`)
