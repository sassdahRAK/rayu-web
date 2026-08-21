declare module 'diff' {
  export interface Change {
    value: string
    added?: boolean
    removed?: boolean
  }
  export function diffLines(oldStr: string, newStr: string, options?: {
    newlineIsToken?: boolean
    ignoreWhitespace?: boolean
    ignoreCase?: boolean
    callback?: (err: any, change: Change) => void
  }): Change[]
  export function diffWords(oldStr: string, newStr: string): Change[]
  export function diffChars(oldStr: string, newStr: string): Change[]
  export function diffJson(oldObj: any, newObj: any): Change[]
  export function createPatch(fileName: string, oldStr: string, newStr: string, oldHeader?: string, newHeader?: string, options?: any): string
  export function createTwoFilesPatch(oldFileName: string, newFileName: string, oldStr: string, newStr: string, oldHeader?: string, newHeader?: string, options?: any): string
  export function applyPatch(source: string, patch: string, options?: any): string
  export function applyPatches(patch: string, options?: any): void
  export function parsePatch(patchStr: string): any[]
  export function merge(mine: string, theirs: string, base: string): { conflict: boolean; result: string }
  export function structuredPatch(oldFileName: string, newFileName: string, oldStr: string, newStr: string, oldHeader?: string, newHeader?: string, options?: any): string
  export function formatPatch(): void
  export function reversePatch(patch: string): string
}
