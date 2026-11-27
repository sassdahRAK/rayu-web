import {
  DESKTOP_INSTALL_OPTIONS,
  DESKTOP_OS_ORDER,
  DESKTOP_RELEASES_URL,
  getDesktopInstallOption,
} from "./desktopInstallers";

describe("desktopInstallers", () => {
  it("serves RayuCode Desktop commands and script paths for all platforms", () => {
    expect(DESKTOP_OS_ORDER).toEqual(["macos", "linux", "windows"]);
    expect(DESKTOP_RELEASES_URL).toBe(
      "https://github.com/Choeng-Rayu/rayucode-app/releases",
    );

    const mac = getDesktopInstallOption("macos");
    expect(mac.cmd).toBe("curl -fsSL https://rayucode.com/desktop | bash");
    expect(mac.scriptPath).toBe("/install-desktop.sh");
    expect(mac.uninstallCmd).toContain("--uninstall");

    const linux = getDesktopInstallOption("linux");
    expect(linux.cmd).toBe("curl -fsSL https://rayucode.com/desktop | bash");
    expect(linux.scriptPath).toBe("/install-desktop.sh");
    expect(linux.note).toContain("--format tar.gz, deb, or rpm");
    expect(linux.formats).toContain(".tar.gz");

    const win = getDesktopInstallOption("windows");
    expect(win.cmd).toBe("irm https://rayucode.com/install-desktop.ps1 | iex");
    expect(win.scriptPath).toBe("/install-desktop.ps1");
    expect(win.note).toContain("-Portable");
    expect(win.formats).toContain("Portable .zip");
    expect(Object.keys(DESKTOP_INSTALL_OPTIONS)).toEqual([
      "macos",
      "linux",
      "windows",
    ]);
  });
});
