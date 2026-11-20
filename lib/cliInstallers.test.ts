import {
  CLI_CHANNEL_META,
  CLI_OS_ORDER,
  getCliInstallOption,
  resolveInitialCliChannel,
} from "./cliInstallers";

describe("cliInstallers", () => {
  it("serves RayuCode v3 Rust commands and scripts for all platforms", () => {
    expect(getCliInstallOption("v3", "macos").cmd).toBe(
      "curl -fsSL https://rayucode.com/install | bash",
    );
    expect(getCliInstallOption("v3", "macos").scriptPath).toBe("/install.sh");
    expect(getCliInstallOption("v3", "linux").installDir).toBe("~/.local/bin");
    expect(getCliInstallOption("v3", "windows").cmd).toBe(
      "irm https://rayucode.com/install.ps1 | iex",
    );
    expect(getCliInstallOption("v3", "windows").scriptPath).toBe(
      "/install.ps1",
    );
  });

  it("serves Legacy v2 Node commands and scripts for all platforms", () => {
    for (const os of ["macos", "linux"] as const) {
      const opt = getCliInstallOption("legacy", os);
      expect(opt.cmd).toBe(
        "curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash",
      );
      expect(opt.scriptPath).toBe("/install-rayu-legacy.sh");
      expect(opt.uninstallCmd).toContain("install-rayu-legacy.sh");
      expect(opt.uninstallCmd).toContain("--uninstall");
    }

    const win = getCliInstallOption("legacy", "windows");
    expect(win.cmd).toBe(
      "irm https://rayucode.com/install-rayu-legacy.ps1 | iex",
    );
    expect(win.scriptPath).toBe("/install-rayu-legacy.ps1");
    expect(win.uninstallCmd).toContain("install-rayu-legacy.ps1");
    expect(win.uninstallCmd).toContain("-Uninstall");
  });

  it("covers all three OS tabs for both v3 and legacy channels", () => {
    expect(CLI_OS_ORDER).toEqual(["macos", "linux", "windows"]);
    expect(CLI_CHANNEL_META.legacy.npmFallbackCmd).toBe(
      "npm install -g @rayu-dev/rayu-cli",
    );
    expect(CLI_CHANNEL_META.v3.npmFallbackCmd).toBeUndefined();
  });

  it("resolves deep links to legacy channel (including typo-tolerant lagacy)", () => {
    expect(resolveInitialCliChannel("#legacy", "")).toBe("legacy");
    expect(resolveInitialCliChannel("#lagacy", "")).toBe("legacy");
    expect(resolveInitialCliChannel("", "?version=legacy")).toBe("legacy");
    expect(resolveInitialCliChannel("", "?channel=v2")).toBe("legacy");
    expect(resolveInitialCliChannel("", "?version=node")).toBe("legacy");
    expect(resolveInitialCliChannel("", "")).toBe("v3");
    expect(resolveInitialCliChannel("#v3", "?version=v3")).toBe("v3");
  });
});
