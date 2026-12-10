import { readFile } from "node:fs/promises";
import path from "node:path";
import { GET } from "../app/desktop/route";

describe("GET /desktop route", () => {
  it("serves public/install-desktop.sh as plain text with nosniff headers", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("cache-control")).toBe(
      "public, max-age=300, must-revalidate",
    );

    const body = await res.text();
    const expected = await readFile(
      path.join(process.cwd(), "public", "install-desktop.sh"),
      "utf8",
    );
    expect(body.startsWith("#!/usr/bin/env bash")).toBe(true);
    expect(body).toBe(expected);
  });

  it("resolves releases and checksums via zero-API-quota GitHub paths before api.github.com", async () => {
    const res = await GET();
    const body = await res.text();

    // Regression guard: unauthenticated api.github.com returns HTTP 403 once the
    // 60 req/hr per-IP quota is exhausted. The served desktop installer must
    // resolve stable tags via releases/latest redirect, preview/fallback tags
    // via releases.atom, and assets via direct SHA256SUMS before touching the API.
    expect(body).toContain("resolve_latest_stable_tag()");
    expect(body).toContain("https://github.com/${REPO}/releases/latest");
    expect(body).toContain("resolve_newest_release_tag()");
    expect(body).toContain("https://github.com/${REPO}/releases.atom");
    expect(body).toContain(
      'DOWNLOAD_BASE="https://github.com/${REPO}/releases/download/${VERSION}"',
    );
    expect(body).toContain('SUMS_URL="${DOWNLOAD_BASE}/SHA256SUMS"');
  });
});
