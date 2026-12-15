/**
 * Tests for the install catalog.
 *
 * The important assertion here is the anti-drift one: every desktop and CLI
 * command the page renders must be the exact string from
 * `lib/desktopInstallers.ts` / `lib/cliInstallers.ts`. If someone edits a
 * one-liner in one place and not the other, this test fails.
 */
import { getCliInstallOption } from "./cliInstallers";
import { getDesktopInstallOption } from "./desktopInstallers";
import {
  PRODUCT_ORDER,
  PRODUCTS,
  installCommandFor,
  promptFor,
  shellLabel,
  type ProductId,
} from "./installProducts";
import { INSTALL_OS_ORDER } from "./installOs";

describe("installProducts · catalog", () => {
  it("lists all four surfaces in order", () => {
    expect(PRODUCT_ORDER).toEqual(["desktop", "cli", "vscode", "studio"]);

    for (const id of PRODUCT_ORDER) {
      const product = PRODUCTS[id];
      expect(product.id).toBe(id);
      expect(product.name.length).toBeGreaterThan(0);
      expect(product.eyebrow.length).toBeGreaterThan(0);
      expect(product.blurb.length).toBeGreaterThan(0);
      expect(product.oneLiner.length).toBeGreaterThan(0);
      expect(product.shortLabel.length).toBeGreaterThan(0);
      expect(product.platforms.length).toBeGreaterThan(0);
    }
  });

  it("marks only desktop and CLI as OS-dependent", () => {
    expect(PRODUCTS.desktop.osDependent).toBe(true);
    expect(PRODUCTS.cli.osDependent).toBe(true);
    expect(PRODUCTS.vscode.osDependent).toBe(false);
    expect(PRODUCTS.studio.osDependent).toBe(false);
  });

  it("badges the CLI as recommended and defaults to the v3 channel", () => {
    expect(PRODUCTS.cli.badge).toBe("Recommended");
    expect(PRODUCTS.cli.defaultChannel).toBe("v3");
    expect(PRODUCTS.cli.channels.v3.meta.badge).toBe("Recommended");
    expect(PRODUCTS.cli.channels.legacy.meta.badge).toBe("Legacy");
    expect(PRODUCTS.cli.channels.legacy.meta.npmFallbackCmd).toBe(
      "npm install -g @rayu-dev/rayu-cli",
    );
  });

  it("reuses the desktop installer options with no drift", () => {
    expect(PRODUCTS.desktop.releasesUrl).toBe(
      "https://github.com/Choeng-Rayu/rayucode-app/releases",
    );

    for (const os of INSTALL_OS_ORDER) {
      const expected = getDesktopInstallOption(os);
      const actual = PRODUCTS.desktop.byOs[os];
      expect(actual).toBe(expected);
      expect(installCommandFor("desktop", os)).toBe(expected.cmd);
    }
  });

  it("reuses the CLI installer options for both channels with no drift", () => {
    for (const channel of ["v3", "legacy"] as const) {
      for (const os of INSTALL_OS_ORDER) {
        const expected = getCliInstallOption(channel, os);
        expect(PRODUCTS.cli.channels[channel].options[os]).toBe(expected);
        expect(installCommandFor("cli", os, channel)).toBe(expected.cmd);
      }
    }

    // The default channel is v3, so the surface cards show the Rust one-liner.
    expect(installCommandFor("cli", "windows")).toBe(
      "irm https://rayucode.com/install.ps1 | iex",
    );
  });

  it("publishes the exact VS Code links the page uses", () => {
    expect(PRODUCTS.vscode.protocolUrl).toBe(
      "vscode:extension/RayuCode.rayucode",
    );
    expect(PRODUCTS.vscode.marketplaceUrl).toBe(
      "https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode",
    );
    expect(PRODUCTS.vscode.installCommand).toBe(
      "code --install-extension RayuCode.rayucode",
    );
    expect(PRODUCTS.vscode.requirement).toBe("VS Code 1.106+");
    expect(PRODUCTS.vscode.docsPath).toBe("/docs/17-vscode-extension");
    expect(installCommandFor("vscode", "linux")).toBe(
      "code --install-extension RayuCode.rayucode",
    );
  });

  it("points Studio at the browser app with the /web-bridge command", () => {
    expect(PRODUCTS.studio.url).toBe("https://studio.rayucode.com");
    expect(PRODUCTS.studio.webBridgeCommand).toBe("/web-bridge");
    expect(installCommandFor("studio", "windows")).toBe("/web-bridge");
    expect(PRODUCTS.studio.facts.length).toBe(3);
    expect(PRODUCTS.studio.facts.join(" ")).toContain("/web-bridge");
  });
});

describe("installProducts · shell labels and prompts", () => {
  it("names the shell the command is typed into", () => {
    expect(shellLabel("macos")).toBe("zsh / bash");
    expect(shellLabel("linux")).toBe("bash");
    expect(shellLabel("windows")).toBe("PowerShell");
  });

  it("returns the matching prompt character", () => {
    expect(promptFor("macos")).toBe("% ");
    expect(promptFor("linux")).toBe("$ ");
    expect(promptFor("windows")).toBe("PS> ");
  });
});

describe("installProducts · every product resolves", () => {
  it("returns a non-empty command or snippet for each product and OS", () => {
    for (const id of PRODUCT_ORDER as ProductId[]) {
      for (const os of INSTALL_OS_ORDER) {
        expect(installCommandFor(id, os).length).toBeGreaterThan(0);
      }
    }
  });
});
