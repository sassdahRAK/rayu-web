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
});
