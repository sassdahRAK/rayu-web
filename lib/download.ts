/**
 * Shared browser blob-download helper.
 *
 * One sequence — mint an object URL, click a synthetic `<a download>`, revoke —
 * is needed by every "download this blob the API just returned" surface (the
 * customer receipt, the admin receipt, the admin CSV export, and the billing
 * invoice table). Keeping it in one place means the ordering, which is
 * load-bearing rather than incidental, only has to be got right once:
 *
 *  * the anchor is appended to the DOM BEFORE `click()`, because Firefox
 *    ignores a click on a detached anchor;
 *  * the object URL is revoked AFTER the click, so the download navigation has
 *    already been queued when the URL is torn down.
 */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
