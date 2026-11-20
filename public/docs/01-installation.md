# 1. Installation

Rayu ships as one product with two surfaces: the **terminal CLI** (`rayu`) and
the **RayuCode VS Code extension**. Start with the CLI below; extension
installation is covered in [VS Code Extension](./17-vscode-extension.md).

## One command, any machine

**macOS / Linux**

```bash
curl -fsSL https://rayucode.com/install | bash
```

**Windows (PowerShell)**

```powershell
irm https://rayucode.com/install.ps1 | iex
```

Run this in **Windows PowerShell 5.1 or PowerShell 7** on Windows 10/11.
A regular PowerShell window is enough; administrator access is not required.
The installer adds Rayu to the current window's `PATH`, so you can immediately
check it with `rayu --version`. Reopen any other terminals to pick up the change.

Then open a new terminal and run:

```bash
rayu
```

No `sudo` is needed, and no Node.js or npm runtime is required — RayuCode v3
ships as a single native Rust binary. Read the script before running it if you
prefer: <https://rayucode.com/install.sh> (<https://rayucode.com/install.ps1>
for Windows).

## What the installer does

1. Detects your OS and CPU architecture (`linux-x86_64`, `linux-aarch64`,
   `macos-aarch64`, `macos-x86_64`, `windows-x86_64`, `windows-aarch64`).
2. Downloads the verified **standalone Rust binary** from public RayuCode
   releases and verifies its SHA-256 checksum against `SHA256SUMS`.
3. Installs the launcher into `~/.local/bin/rayu` on macOS/Linux (or
   `%LOCALAPPDATA%\rayu\bin\rayu.exe` on Windows) — never a system directory —
   and adds that directory to your `PATH`.
4. If you have an older Node-based Rayu CLI (`v2.x`), **after** the new Rust
   binary is fully downloaded and verified, the installer renames the old binary
   to `rayu-legacy`, preserves all settings/API keys/sessions in `~/.rayu`, and
   asks whether you want to uninstall `rayu-legacy` right away or keep it.

Every download is checksum-verified. A mismatch aborts the install and leaves
any existing installation untouched.

## Options

Pass flags through the pipe with `-s --`:

```bash
# a specific v3 release
curl -fsSL https://rayucode.com/install | bash -s -- --version v3.0.0

# somewhere else, and leave my shell profiles alone
curl -fsSL https://rayucode.com/install | bash -s -- --dir ~/bin --no-modify-path

# automatically uninstall legacy Node rayu (rayu-legacy) after upgrade
curl -fsSL https://rayucode.com/install | bash -s -- --remove-legacy

# keep legacy Node rayu as rayu-legacy without prompting
curl -fsSL https://rayucode.com/install | bash -s -- --keep-legacy

# all options
curl -fsSL https://rayucode.com/install | bash -s -- --help
```

| Flag | Meaning |
|------|---------|
| `--version <v>` | Install an exact v3.x release tag |
| `--dir <path>` | Launcher directory (default `~/.local/bin`) |
| `--no-modify-path` | Do not touch shell profiles |
| `--remove-legacy` | Automatically uninstall `rayu-legacy` after upgrade |
| `--keep-legacy` | Keep `rayu-legacy` without prompting |
| `--uninstall` | Remove RayuCode binaries (keeps `~/.rayu` user data) |
| `--quiet` | Less output (non-interactive) |

On Windows the same options are PowerShell parameters (`-Version`, `-Dir`,
`-NoModifyPath`, `-RemoveLegacy`, `-KeepLegacy`, `-Uninstall`, `-Quiet`).
Because `irm | iex` cannot forward arguments, download the script first:

```powershell
irm https://rayucode.com/install.ps1 -OutFile install.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -Version v3.0.0
```

This applies the execution policy only to that installer process. It also works
when the current window blocks running downloaded `.ps1` files.

## Updating

```bash
rayu update
```

- **On RayuCode v3 (Rust)**: `rayu update` fetches the latest verified release
  binary, checks `SHA256SUMS`, atomically swaps the installed version, and
  reloads any running background daemon.
- **Upgrading from Legacy Node v2**: running `rayu update` (or re-running the
  `https://rayucode.com/install` / `install.ps1` one-liner) installs RayuCode
  v3, renames the old Node CLI to `rayu-legacy`, and asks whether to uninstall
  `rayu-legacy`.

## Legacy Node CLI (v2)

If you specifically need the older Node/Bun v2 installer:

```bash
# macOS / Linux
curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash
```

```powershell
# Windows (PowerShell)
irm https://rayucode.com/install-rayu-legacy.ps1 | iex
```

To uninstall a kept `rayu-legacy` installation later:

```bash
curl -fsSL https://rayucode.com/install-rayu-legacy.sh | bash -s -- --uninstall
```

## Uninstalling

```bash
curl -fsSL https://rayucode.com/install | bash -s -- --uninstall
```

On Windows, download `install.ps1` and pass `-Uninstall`.

This removes the RayuCode binaries and launchers. Your settings and credentials
in `~/.rayu` are kept — delete them with `rm -rf ~/.rayu` if you want a clean
slate.

## Alternatives

### npm (needs Node >= 18)

```bash
npm install -g @rayu-dev/rayu-cli
```

Use a writable global npm prefix. If you hit `EACCES`, point npm at a directory
you own instead of using `sudo`:

```bash
npm config set prefix ~/.npm-global
export PATH="$HOME/.npm-global/bin:$PATH"
```

Run it once without installing anything:

```bash
npx @rayu-dev/rayu-cli
```

### Bun / pnpm / yarn

```bash
bun install -g @rayu-dev/rayu-cli
pnpm add -g @rayu-dev/rayu-cli
yarn global add @rayu-dev/rayu-cli
```

### Linux packages

`.deb` and `.rpm` packages install the binary to `/usr/bin/rayu` system-wide.

### VS Code extension

The RayuCode extension is installed into VS Code itself — from the Marketplace
(`code --install-extension RayuCode.rayucode`) or from
<https://rayucode.com/download>. See
[VS Code Extension](./17-vscode-extension.md).

## Troubleshooting

**`rayu: command not found` right after installing.** The `PATH` change only
applies to new shells. Either open a new terminal or run:

```bash
export PATH="$HOME/.rayu/bin:$PATH"
```

**The installer warns that another `rayu` is earlier on your `PATH`.** An older
`npm install -g` copy is shadowing the new one. Remove it:

```bash
npm uninstall -g @rayu-dev/rayu-cli
```

**Alpine / musl.** Handled automatically: the installer detects musl and uses a
compatible runtime. If no prebuilt release exists for your platform, install
Node yourself (`apk add nodejs`) and re-run.

**Windows: "this installer needs tar.exe".** The JavaScript fallback path uses
`tar.exe`, which ships with Windows 10 1803 and later. On older builds install
Node 22 or newer and use `npm install -g @rayu-dev/rayu-cli` instead.

**`checksum mismatch`.** The download was corrupted or tampered with. Nothing was
installed. Retry; if it persists, report it with the printed hashes.

> Runtime note: full-text search works best with `ripgrep` (`rg`) installed, and
> git features require `git`. Neither is bundled — install them for full
> functionality (Rayu still runs without them, with reduced search and git
> support).

Next: [Quickstart →](./02-quickstart.md)
