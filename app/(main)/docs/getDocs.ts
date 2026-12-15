import {
  getDocsSnapshot,
  listDocItemsFromSnapshot,
  slugToDocTitle,
} from '@/lib/docsSource'
import type { DocItem } from './docText'
import type { NavGroup } from './docsNav'

export type { DocItem }

export interface DocsState {
  available: boolean
  docs: DocItem[]
  files: ReadonlyMap<string, string>
  manifest: NavGroup[] | undefined
}

const EMPTY_FILES: ReadonlyMap<string, string> = new Map()

export async function getDocsState(): Promise<DocsState> {
  const snapshot = await getDocsSnapshot()
  if (!snapshot) {
    return {
      available: false,
      docs: [],
      files: EMPTY_FILES,
      manifest: undefined,
    }
  }
  return {
    available: true,
    docs: listDocItemsFromSnapshot(snapshot),
    files: snapshot.files,
    manifest: snapshot.manifest,
  }
}

export async function getDocsNavManifest(): Promise<NavGroup[] | undefined> {
  const snapshot = await getDocsSnapshot()
  return snapshot?.manifest
}

export async function getDocs(): Promise<DocItem[]> {
  const snapshot = await getDocsSnapshot()
  return snapshot ? listDocItemsFromSnapshot(snapshot) : []
}

export async function getDoc(slug: string): Promise<string | null> {
  if (!slug || /[\\/]/.test(slug)) return null
  const snapshot = await getDocsSnapshot()
  return snapshot?.files.get(slug) ?? null
}

export async function getDocContent(slug: string): Promise<string | null> {
  return getDoc(slug)
}

export { slugToDocTitle }
