declare module 'file-saver' {
  export interface FileSaverOptions {
    autoBom?: boolean
  }
  export function saveAs(blob: Blob, filename?: string, options?: FileSaverOptions): void
  export function saveAs(url: string, filename?: string, options?: FileSaverOptions): void
}
