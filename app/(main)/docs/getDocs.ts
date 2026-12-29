import {
  buildSearchEntries,
  getDocsSnapshot,
  listDocItemsFromSnapshot,
  slugToDocTitle,
  type DocsSnapshot,
} from '@/lib/docsSource'
import type { DocItem } from './docText'
import { parseNavManifest, type NavGroup, type SearchEntry } from './docsNav'
import { LOCAL_DOC_FILES, LOCAL_DOCS_MANIFEST } from './localDocs'

export type { DocItem }

export interface DocsState {
  available: boolean
  /** Where the docs came from: live GitHub snapshot, bundled mirror, or nowhere. */
  source: 'live' | 'local' | 'none'
  docs: DocItem[]
  files: ReadonlyMap<string, string>
  manifest: NavGroup[] | undefined
  /**
   * Search index built from the bundled mirror. Only present when the live
   * snapshot is unavailable, so the search dialog can still answer without
   * shipping the index on every normal page load.
   */
  searchFallback?: SearchEntry[]
}

const EMPTY_FILES: ReadonlyMap<string, string> = new Map()

let localSnapshot: DocsSnapshot | null = null
let localSearchIndex: SearchEntry[] | null = null

/**
 * The bundled mirror of RayuCode-Docs used only when the live snapshot cannot
 * be reached. `getDocsSnapshot` always runs first and wins whenever it returns
 * any docs, so live precedence is unchanged.
 */
function getLocalSnapshot(): DocsSnapshot {
  if (!localSnapshot) {
    localSnapshot = {
      files: new Map(Object.entries(LOCAL_DOC_FILES)),
      readme: null,
      changelog: null,
      manifest: parseNavManifest(LOCAL_DOCS_MANIFEST),
      fetchedAt: 0,
    }
  }
  return localSnapshot
}

function getLocalSearchIndex(snapshot: DocsSnapshot): SearchEntry[] {
  if (!localSearchIndex) localSearchIndex = buildSearchEntries(snapshot)
  return localSearchIndex
}

function stateFromSnapshot(snapshot: DocsSnapshot, source: 'live' | 'local'): DocsState {
  const docs = listDocItemsFromSnapshot(snapshot)
  return {
    available: true,
    source,
    docs,
    files: snapshot.files,
    manifest: snapshot.manifest,
    ...(source === 'local' ? { searchFallback: getLocalSearchIndex(snapshot) } : {}),
  }
}

function hasDocs(snapshot: DocsSnapshot | null): snapshot is DocsSnapshot {
  return Boolean(snapshot && snapshot.files.size > 0)
}

export async function getDocsState(): Promise<DocsState> {
  const live = await getDocsSnapshot()
  if (hasDocs(live)) return stateFromSnapshot(live, 'live')

  const local = getLocalSnapshot()
  if (local.files.size > 0) return stateFromSnapshot(local, 'local')

  return {
    available: false,
    source: 'none',
    docs: [],
    files: EMPTY_FILES,
    manifest: undefined,
  }
}

export async function getDocsNavManifest(): Promise<NavGroup[] | undefined> {
  const snapshot = await getDocsSnapshot()
  return hasDocs(snapshot) ? snapshot.manifest : getLocalSnapshot().manifest
}

export async function getDocs(): Promise<DocItem[]> {
  const live = await getDocsSnapshot()
  return listDocItemsFromSnapshot(hasDocs(live) ? live : getLocalSnapshot())
}

export async function getDoc(slug: string): Promise<string | null> {
  if (!slug || /[\\/]/.test(slug)) return null
  const live = await getDocsSnapshot()
  const files = hasDocs(live) ? live.files : getLocalSnapshot().files
  return files.get(slug) ?? null
}

export async function getDocContent(slug: string): Promise<string | null> {
  return getDoc(slug)
}

export { slugToDocTitle }
