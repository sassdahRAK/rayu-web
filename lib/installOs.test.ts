/**
 * Tests for `detectOs`, the visitor-OS seed used by `/download`.
 *
 * The detection feeds a copy box, so a wrong answer shows a Windows visitor a
 * `curl | bash` one-liner. Windows must be checked before Linux (Chromium on
 * Windows historically also carried "X11" tokens in some builds) and a
 * Macintosh token wins over an Android-like token in iPad UA strings.
 */
import {
  INSTALL_OS_LABEL,
  INSTALL_OS_ORDER,
  INSTALL_OS_STORAGE_KEY,
  detectOs,
  isInstallOs,
} from "./installOs";

// Real-world UA strings, trimmed only of irrelevant build numbers.
const UA = {
  windows10Chrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  windows11Edge:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0",
  windowsRt:
    "Mozilla/5.0 (compatible; MSIE 10.0; Windows NT 6.2; ARM; Trident/6.0; Touch)",
  windowsPhone:
    "Mozilla/5.0 (Windows Phone 10.0; Android 4.2.1; Microsoft; Lumia 950) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/46.0.2486.0 Mobile Safari/537.36 Edge/13.10586",
  windowsIemobile:
    "Mozilla/5.0 (compatible; MSIE 9.0; Windows Phone OS 7.5; Trident/5.0; IEMobile/9.0)",
  ubuntuFirefox:
    "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0",
  linuxChrome:
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  macSafari:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_2) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15",
  macChrome:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  ipad:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  powerPcMac: "Mozilla/5.0 (Macintosh; U; PPC Mac OS X; en) AppleWebKit/125.2 (KHTML, like Gecko) Safari/125.8",
} as const;

describe("detectOs", () => {
  it("detects Windows 10 and 11 browsers", () => {
    expect(detectOs(UA.windows10Chrome)).toBe("windows");
    expect(detectOs(UA.windows11Edge)).toBe("windows");
  });

  it("detects the older Windows variants PowerShell users may be on", () => {
    expect(detectOs(UA.windowsRt)).toBe("windows");
    expect(detectOs(UA.windowsPhone)).toBe("windows");
    expect(detectOs(UA.windowsIemobile)).toBe("windows");
  });

  it("detects Linux from Firefox and Chrome on Ubuntu", () => {
    expect(detectOs(UA.ubuntuFirefox)).toBe("linux");
    expect(detectOs(UA.linuxChrome)).toBe("linux");
  });

  it("detects macOS from Safari and Chrome", () => {
    expect(detectOs(UA.macSafari)).toBe("macos");
    expect(detectOs(UA.macChrome)).toBe("macos");
    expect(detectOs(UA.powerPcMac)).toBe("macos");
  });

  it("treats an iPad desktoping as macOS (a Macintosh token is present)", () => {
    expect(detectOs(UA.ipad)).toBe("macos");
  });

  it("returns null for empty or unreadable agents instead of guessing", () => {
    expect(detectOs("")).toBeNull();
    expect(detectOs("   ")).toBeNull();
    expect(detectOs("some-crawler/1.0 (+https://example.com/bot)")).toBeNull();
  });

  it("is case-insensitive", () => {
    expect(detectOs("WINDOWS NT 10.0")).toBe("windows");
    expect(detectOs("x11; UBUNTU; LINUX x86_64")).toBe("linux");
    expect(detectOs("MACINTOSH; INTEL MAC OS X 14_2")).toBe("macos");
  });

  it("prefers Windows when a UA carries more than one OS token", () => {
    // Chromium's Windows build mentions "Win64" alongside generic tokens.
    expect(detectOs("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Linux")).toBe(
      "windows",
    );
  });

  it("exposes labels, order, storage key and a narrow guard", () => {
    expect(INSTALL_OS_ORDER).toEqual(["macos", "linux", "windows"]);
    expect(INSTALL_OS_LABEL).toEqual({
      macos: "macOS",
      linux: "Linux",
      windows: "Windows",
    });
    expect(INSTALL_OS_STORAGE_KEY).toBe("rayu-install-os");

    expect(isInstallOs("linux")).toBe(true);
    expect(isInstallOs("windows")).toBe(true);
    expect(isInstallOs("macos")).toBe(true);
    expect(isInstallOs("beos")).toBe(false);
    expect(isInstallOs(null)).toBe(false);
    expect(isInstallOs(undefined)).toBe(false);
    expect(isInstallOs(2)).toBe(false);
  });
});
