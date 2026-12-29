import { SITE_URL } from '@/lib/site'

/**
 * Common RayuCode issues shown on /faq under "Common issues".
 *
 * Every command and path is taken from the RayuCode docs bundle (the Khmer
 * markdown in ../docs/km mirrors the English docs). Each issue also builds a
 * self-contained prompt for an AI assistant, so a visitor can read the issue
 * and hand the whole context over without the page.
 */

export type FaqIssueLang = 'en' | 'km'

export interface FaqIssueDoc {
  /** Label shown on the page and in the copied prompt. */
  label: string
  /** Site-relative path, e.g. `/docs/01-installation`. */
  href: string
}

export interface FaqIssue {
  /** Anchor on /faq, e.g. `issue-command-not-found`. Do not rename: links point here. */
  id: string
  title: string
  /** One or two sentences: what the visitor sees. Inline `code` is rendered. */
  symptom: string
  /** Ordered checks and fixes. Inline `code` is rendered. */
  steps: string[]
  docs: FaqIssueDoc[]
}

const DOCS = {
  installation: { en: 'Installation', km: 'ការដំឡើង', href: '/docs/01-installation' },
  providers: {
    en: 'Providers & authentication',
    km: 'អ្នកផ្តល់សេវា និងការផ្ទៀងផ្ទាត់អត្តសញ្ញាណ',
    href: '/docs/03-providers',
  },
  cliReference: { en: 'CLI reference', km: 'ឯកសារយោង CLI', href: '/docs/06-cli-reference' },
  troubleshooting: { en: 'Troubleshooting', km: 'ការដោះស្រាយបញ្ហា', href: '/docs/10-troubleshooting' },
  remote: {
    en: 'Remote SSH & bridges',
    km: 'SSH ពីចម្ងាយ និងស្ពានភ្ជាប់',
    href: '/docs/11-remote-ssh-and-bridges',
  },
  vscode: { en: 'VS Code extension', km: 'ផ្នែកបន្ថែម VS Code', href: '/docs/17-vscode-extension' },
  credits: { en: 'Credits and limits', km: 'ឥណទាន និងដែនកំណត់', href: '/docs/19-credits-and-limits' },
  mcp: { en: 'MCP servers', km: 'ម៉ាស៊ីនមេ MCP', href: '/docs/27-mcp' },
  terminals: { en: 'IDEs & terminals', km: 'IDE និង terminal', href: '/docs/31-ide-and-terminals' },
  plans: { en: 'Plans and pricing', km: 'កញ្ចប់តម្លៃ', href: '/plans' },
} as const

type DocKey = keyof typeof DOCS

const pickDocs = (lang: FaqIssueLang, keys: DocKey[]): FaqIssueDoc[] =>
  keys.map((key) => ({ label: DOCS[key][lang], href: DOCS[key].href }))

export const FAQ_ISSUES_EN: FaqIssue[] = [
  {
    id: 'issue-command-not-found',
    title: 'rayu: command not found after install',
    symptom:
      'The terminal prints `rayu: command not found` right after installing. The shell has not reloaded `PATH`, or an older Node v2 install is listed before the new binary.',
    steps: [
      'Open a new terminal so your shell loads the new `PATH`, then run `rayu version`.',
      'On macOS and Linux, make sure `~/.local/bin` comes before `~/.cargo/bin` and old npm global folders. Add `export PATH="$HOME/.local/bin:$PATH"` to `~/.zshrc` or `~/.bashrc`, then open a new terminal.',
      'Check which binary your shell finds: `which rayu` on macOS and Linux, or `Get-Command rayu` in PowerShell.',
      'If an old Node v2 install is still shadowing it, remove it with `npm uninstall -g @rayu-dev/rayu-cli`.',
      'If the binary is missing, install it again: `curl -fsSL https://rayucode.com/install | bash` on macOS and Linux, or `irm https://rayucode.com/install.ps1 | iex` in PowerShell.',
    ],
    docs: pickDocs('en', ['installation', 'troubleshooting']),
  },
  {
    id: 'issue-sign-in-fails',
    title: 'Sign-in fails or requests say authentication required',
    symptom:
      '`rayu login` does not finish, a session expires, or requests return 401/403 because the sign-in token or `RAYU_API_KEY` is missing, expired, or not allowed for your plan.',
    steps: [
      'Sign in again on the surface you use: run `rayu login` in the terminal (or `rayu login --no-browser` over SSH), choose Sign in in the desktop app, or run "Rayucode: Sign in to Rayu" from the VS Code Command Palette.',
      'Check the session with `rayu auth status` and `rayu auth doctor --validate`. The doctor tests token refresh and that `https://api.rayucode.com` and `https://gateway.rayucode.com` are reachable.',
      'If you use `RAYU_API_KEY`, open Dashboard → API Keys and check the key is active and not restricted by `allowedModels`. API keys need a Pro, Plus, Max or eligible team plan; on Free or Basic, use `rayu login` instead.',
      'Test the gateway directly with `curl https://gateway.rayucode.com/v1/models -H "Authorization: Bearer $RAYU_API_KEY"` and check `~/.config/rayucode/rayu.env` for typos or stray quotes.',
      'Each surface keeps its own sign-in file (`~/.rayu/rayu-auth.json`, `~/.rayu/auth/desktop.json`, `~/.rayu/auth/vscode.json`); signing out of one does not sign out of the others.',
    ],
    docs: pickDocs('en', ['providers', 'troubleshooting']),
  },
  {
    id: 'issue-credits-or-limits',
    title: 'Requests are refused: out of credits or a plan limit',
    symptom:
      'A request stops before it starts with a 402 or 429 credit, pace or daily-limit error, or a model is missing from `/model` because your plan does not include it.',
    steps: [
      'Check your plan, credits and limits with `/account rayu status` in the session, or `rayu account status` and `rayu usage` from the shell. `/usage` shows the limits for the connected provider.',
      'When the period quota and the pay-as-you-go balance are both used up, wait for the billing period to renew, top up pay-as-you-go credit in the dashboard (minimum $1), or move to a higher plan.',
      'If a weekly or 5-hour pace limit is hit, wait for the retry time shown in the error, or turn off spending pace in the dashboard pacing settings (Basic and above).',
      'Refresh the model list with `/refresh-model-list` and check `rayu model list --verbose`; models above your plan level stay hidden until you upgrade.',
      'The Free plan allows 50 turns per UTC day, reset at UTC midnight. Rejected requests never use credits or a daily turn.',
    ],
    docs: pickDocs('en', ['credits', 'plans']),
  },
  {
    id: 'issue-update-fails',
    title: 'Update fails or rayu still runs the old version',
    symptom:
      'After updating, the terminal still runs the previous version, the shared daemon and the binary disagree, or the installer stops on a checksum or channel error.',
    steps: [
      'Check the version with `rayu version`, then update on the release channel you want: `rayu update --channel stable` (or `--channel preview` for pre-releases).',
      'If the shared daemon still serves the old binary after an update, hand over or stop it: `rayu server reload`, `rayu server reload --force`, or `rayu server stop --force`.',
      'See which binary is on your PATH with `which rayu` and make sure `~/.local/bin` comes before `~/.cargo/bin` and old npm global folders.',
      'If the installer stops, download the release directly and check it against the published `SHA256SUMS`, or install the desktop app or VS Code extension from the download page instead.',
      'If the binary is damaged, reinstall the CLI with `curl -fsSL https://rayucode.com/install | bash` on macOS and Linux, or `irm https://rayucode.com/install.ps1 | iex` in PowerShell.',
    ],
    docs: pickDocs('en', ['installation', 'cliReference']),
  },
  {
    id: 'issue-khmer-font',
    title: 'Khmer text overlaps or breaks in the terminal',
    symptom:
      'Khmer words look stacked on top of each other, vowels or diacritics are missing, or letters show as boxes in the terminal.',
    steps: [
      'Update RayuCode, then change or reset the terminal font inside the session with `/config-font`. RayuCode ships its own Khmer font and joins the letters itself.',
      'On Windows, install Windows Terminal 1.21 or newer, which the built-in Khmer font needs.',
      'Use a modern terminal with Unicode support: Kitty, WezTerm, Ghostty, iTerm2, Windows Terminal or a recent GNOME Terminal.',
      'Make sure the terminal uses a UTF-8 locale, and that a shell theme or tmux config is not overriding the font family for the TUI.',
    ],
    docs: pickDocs('en', ['terminals']),
  },
  {
    id: 'issue-desktop-vscode-connection',
    title: 'VS Code extension or Desktop cannot find Rayu or connect',
    symptom:
      'The editor or desktop app reports that it cannot reach the Rayu daemon, the sign-in bridge is disconnected, or it cannot find the `rayu` binary.',
    steps: [
      'Install the CLI, or let the extension download `rayu` automatically, then check `rayu version` and sign in with `rayu login`. The VS Code extension needs VS Code 1.106 or newer.',
      'Restart VS Code or the desktop app. In VS Code, run "Rayucode: Runtime Doctor" from the Command Palette; a shared daemon owned by the CLI or Desktop shows as Shared on purpose.',
      'In Desktop, open Settings → Connections & Daemon to check ping latency and restart or restore the daemon bridge.',
      'Check the shared daemon socket: `$XDG_RUNTIME_DIR/rayu-api.sock` on Linux, `~/.rayu/runtime/` on macOS, or the named pipe `\\\\.\\pipe\\rayu-api` on Windows.',
      'If you use a custom binary path, set `RAYU_BINARY=/path/to/rayu` or `rayucode.binaryPath` in VS Code. Signing in on the CLI does not sign in the editor, so sign in there too.',
    ],
    docs: pickDocs('en', ['vscode', 'troubleshooting']),
  },
  {
    id: 'issue-remote-ssh-bridge',
    title: 'Remote SSH or Web Bridge session stops connecting',
    symptom:
      'A `rayu --ssh` session disconnects, or a session you attached with `/web-bridge` no longer appears when you open `/remote` in Rayu Studio.',
    steps: [
      'In the running CLI or VS Code session, check and restart the Web Bridge with `/web-bridge status`, `/web-bridge`, or `/web-bridge off`. The session must be signed in first.',
      'Reconnect to a remote host with `rayu --ssh <alias> --remote-working-dir /srv/my-app`. If `rayu` on the remote host is outside `PATH`, pass `--ssh-binary /path/to/rayu`.',
      'Sign in on the remote host: run `/login` inside the SSH TUI, or `rayu login --no-browser` on the host and open the QR code or URL it prints.',
      'If the shared daemon is stuck, start, reload or stop it: `rayu server start`, `rayu server reload`, or `rayu server stop --force`.',
      'For paired web or mobile clients, review or revoke devices with `rayu pair --list` and `rayu pair --revoke <TARGET>`, then pair again with `rayu pair`.',
    ],
    docs: pickDocs('en', ['remote', 'cliReference']),
  },
  {
    id: 'issue-mcp-tool-missing',
    title: 'MCP server or its tools are missing',
    symptom:
      'A configured MCP server does not appear, its tools are not offered to the model, or an OAuth-protected server rejects the connection.',
    steps: [
      'See what Rayu sees: `rayu mcp list` lists configured servers and local auth state, and `rayu mcp test <SERVER>` connects once and lists the server\'s tools.',
      'Declare servers in `~/.rayu/mcp.json`, `./.mcp.json` or `./.rayu/mcp.json` under the `mcpServers` key (`servers` is also accepted). Later sources win for the same server name.',
      'For a remote OAuth server, sign in with `rayu mcp login <SERVER>`. `rayu mcp test` never starts OAuth.',
      'Start a new session after adding a server: tool schemas are captured when a session starts, so a new server only appears after a restart, and `/refresh-model-list` does not add it.',
      '`rayu run` loads `~/.rayu/mcp.json` like the TUI, so headless runs offer the same `mcp__*` tools.',
    ],
    docs: pickDocs('en', ['mcp', 'cliReference']),
  },
]

export const FAQ_ISSUES_KM: FaqIssue[] = [
  {
    id: 'issue-command-not-found',
    title: 'rayu: command not found បន្ទាប់ពីដំឡើង',
    symptom:
      'terminal បង្ហាញថា `rayu: command not found` ភ្លាមៗបន្ទាប់ពីដំឡើង ព្រោះ shell មិនទាន់ផ្ទុក `PATH` ថ្មី ឬការដំឡើង Node v2 ចាស់នៅពីមុខ binary ថ្មី។',
    steps: [
      'បើក terminal ថ្មី ដើម្បីឱ្យ shell ផ្ទុក `PATH` ថ្មី រួចផ្ទៀងផ្ទាត់ដោយ `rayu version`។',
      'នៅលើ macOS និង Linux សូមប្រាកដថា `~/.local/bin` មកមុន `~/.cargo/bin` និងថត npm សកលចាស់ៗ។ បន្ថែម `export PATH="$HOME/.local/bin:$PATH"` ទៅ `~/.zshrc` ឬ `~/.bashrc` រួចបើក terminal ថ្មី។',
      'ពិនិត្យថា shell រកឃើញ binary ណា៖ `which rayu` លើ macOS និង Linux ឬ `Get-Command rayu` ក្នុង PowerShell។',
      'ប្រសិនបើការដំឡើង Node v2 ចាស់នៅតែបាំងវា សូមលុបចេញដោយ `npm uninstall -g @rayu-dev/rayu-cli`។',
      'ប្រសិនបើ binary បាត់ សូមដំឡើងឡើងវិញ៖ `curl -fsSL https://rayucode.com/install | bash` លើ macOS និង Linux ឬ `irm https://rayucode.com/install.ps1 | iex` ក្នុង PowerShell។',
    ],
    docs: pickDocs('km', ['installation', 'troubleshooting']),
  },
  {
    id: 'issue-sign-in-fails',
    title: 'ចូលគណនីមិនបាន ឬសំណើប្រាប់ថាត្រូវការការផ្ទៀងផ្ទាត់អត្តសញ្ញាណ',
    symptom:
      '`rayu login` មិនបានបញ្ចប់ សេសសិនផុតកំណត់ ឬសំណើត្រឡប់ 401/403 ព្រោះ token ចូលគណនី ឬ `RAYU_API_KEY` បាត់ ផុតកំណត់ ឬមិនត្រូវបានអនុញ្ញាតសម្រាប់កញ្ចប់របស់អ្នក។',
    steps: [
      'ចូលគណនីម្តងទៀតសម្រាប់ផ្ទៃប្រតិបត្តិការដែលអ្នកប្រើ៖ ដំណើរការ `rayu login` ក្នុង terminal (ឬ `rayu login --no-browser` តាម SSH) ចុច Sign in ក្នុងកម្មវិធី Desktop ឬដំណើរការ "Rayucode: Sign in to Rayu" ពី VS Code Command Palette។',
      'ពិនិត្យសេសសិនដោយ `rayu auth status` និង `rayu auth doctor --validate` ដែលផ្ទៀងផ្ទាត់ token refresh និងភាពអាចភ្ជាប់ទៅ `https://api.rayucode.com` និង `https://gateway.rayucode.com`។',
      'ប្រសិនបើប្រើ `RAYU_API_KEY` សូមបើក Dashboard → API Keys ហើយពិនិត្យថាកូនសោសកម្ម និងមិនត្រូវបានរឹតបន្តឹងដោយ `allowedModels`។ កូនសោ API តម្រូវឱ្យមានកញ្ចប់ Pro, Plus, Max ឬកញ្ចប់ក្រុមដែលមានលក្ខណៈសម្បត្តិគ្រប់គ្រាន់។ លើ Free ឬ Basic សូមប្រើ `rayu login` ជំនួសវិញ។',
      'សាកល្បង gateway ដោយផ្ទាល់ដោយ `curl https://gateway.rayucode.com/v1/models -H "Authorization: Bearer $RAYU_API_KEY"` ហើយពិនិត្យ `~/.config/rayucode/rayu.env` រកកំហុសសរសេរ ឬសញ្ញាសម្រង់លើស។',
      'ផ្ទៃប្រតិបត្តិការនីមួយៗរក្សាទុកឯកសារចូលគណនីដោយឡែក (`~/.rayu/rayu-auth.json`, `~/.rayu/auth/desktop.json`, `~/.rayu/auth/vscode.json`)។ ការចាកចេញពីមួយមិនធ្វើឱ្យអ្នកចាកចេញពីផ្សេងទៀតទេ។',
    ],
    docs: pickDocs('km', ['providers', 'troubleshooting']),
  },
  {
    id: 'issue-credits-or-limits',
    title: 'សំណើត្រូវបានបដិសេធ៖ អស់ឥណទាន ឬជាប់ដែនកំណត់កញ្ចប់',
    symptom:
      'សំណើឈប់មុនពេលចាប់ផ្តើម ជាមួយកំហុស 402 ឬ 429 អំពីឥណទាន ចង្វាក់ចំណាយ ឬដែនកំណត់ប្រចាំថ្ងៃ ឬម៉ូដែលមួយបាត់ពី `/model` ព្រោះកញ្ចប់របស់អ្នកមិនរួមបញ្ចូលវា។',
    steps: [
      'ពិនិត្យកញ្ចប់តម្លៃ ឥណទាន និងដែនកំណត់ដោយ `/account rayu status` ក្នុងសេសសិន ឬ `rayu account status` និង `rayu usage` ពី shell។ `/usage` បង្ហាញដែនកំណត់សម្រាប់អ្នកផ្តល់សេវាដែលបានភ្ជាប់។',
      'នៅពេលកូតារយៈពេល និងសមតុល្យបង់តាមការប្រើប្រាស់ (PAYG) អស់ទាំងពីរ សូមរង់ចាំការបន្តរយៈពេលវិក្កយបត្រ បញ្ចូលប្រាក់បន្ថែមក្នុងផ្ទាំងគ្រប់គ្រង (អប្បបរមា $1) ឬដំឡើងទៅកញ្ចប់ខ្ពស់ជាង។',
      'ប្រសិនបើប៉ះដែនកំណត់ចង្វាក់ចំណាយប្រចាំសប្តាហ៍ ឬវគ្គ 5 ម៉ោង សូមរង់ចាំរហូតដល់ពេលព្យាយាមឡើងវិញដែលកំហុសបានប្រាប់ ឬបិទចង្វាក់ចំណាយក្នុងការកំណត់ចង្វាក់របស់ផ្ទាំងគ្រប់គ្រង (Basic ឡើងទៅ)។',
      'ធ្វើឱ្យបញ្ជីម៉ូដែលស្រស់ថ្មីដោយ `/refresh-model-list` ហើយពិនិត្យ `rayu model list --verbose`។ ម៉ូដែលខ្ពស់ជាងកម្រិតកញ្ចប់របស់អ្នកនឹងត្រូវបានលាក់រហូតដល់អ្នកដំឡើងកញ្ចប់។',
      'កញ្ចប់ Free អនុញ្ញាត 50 វេនក្នុងមួយថ្ងៃ UTC ដែលកំណត់ឡើងវិញនៅពាក់កណ្តាលអធ្រាត្រម៉ោង UTC។ ការបដិសេធមិនដែលចំណាយឥណទាន ឬវេនប្រចាំថ្ងៃឡើយ។',
    ],
    docs: pickDocs('km', ['credits', 'plans']),
  },
  {
    id: 'issue-update-fails',
    title: 'ការធ្វើបច្ចុប្បន្នភាពបរាជ័យ ឬ rayu នៅតែដំណើរការកំណែចាស់',
    symptom:
      'បន្ទាប់ពីធ្វើបច្ចុប្បន្នភាព terminal នៅតែដំណើរការកំណែមុន daemon និង binary មិនត្រូវគ្នា ឬកម្មវិធីដំឡើងឈប់ដោយកំហុស checksum ឬឆានែល។',
    steps: [
      'ពិនិត្យកំណែដោយ `rayu version` រួចធ្វើបច្ចុប្បន្នភាពលើឆានែលដែលអ្នកចង់បាន៖ `rayu update --channel stable` (ឬ `--channel preview` សម្រាប់ pre-release)។',
      'ប្រសិនបើ daemon រួមនៅតែបម្រើ binary ចាស់បន្ទាប់ពីធ្វើបច្ចុប្បន្នភាព សូមបញ្ជូនការងារ ឬបញ្ឈប់វា៖ `rayu server reload`, `rayu server reload --force` ឬ `rayu server stop --force`។',
      'ពិនិត្យថា binary ណាដែលនៅលើ `PATH` ដោយ `which rayu` ហើយប្រាកដថា `~/.local/bin` មកមុន `~/.cargo/bin` និងថត npm សកលចាស់ៗ។',
      'ប្រសិនបើកម្មវិធីដំឡើងឈប់ សូមទាញយក release ដោយផ្ទាល់ ហើយផ្ទៀងផ្ទាត់វាជាមួយ `SHA256SUMS` ដែលបានផ្សព្វផ្សាយ ឬដំឡើង Desktop ឬ VS Code extension ពីទំព័រទាញយកជំនួសវិញ។',
      'ប្រសិនបើ binary ខូច សូមដំឡើង CLI ឡើងវិញដោយ `curl -fsSL https://rayucode.com/install | bash` (macOS និង Linux) ឬ `irm https://rayucode.com/install.ps1 | iex` (PowerShell)។',
    ],
    docs: pickDocs('km', ['installation', 'cliReference']),
  },
  {
    id: 'issue-khmer-font',
    title: 'អក្សរខ្មែរត្រួតលើគ្នា ឬបង្ហាញខូចក្នុង terminal',
    symptom:
      'ពាក្យខ្មែរមើលទៅដូចជាត្រួតលើគ្នា ស្រៈ ឬសញ្ញាបាត់ ឬអក្សរបង្ហាញជាប្រអប់ក្នុង terminal។',
    steps: [
      'ធ្វើបច្ចុប្បន្នភាព RayuCode រួចប្តូរ ឬកំណត់ពុម្ពអក្សរ terminal ឡើងវិញក្នុងសេសសិនដោយ `/config-font`។ RayuCode នាំមកនូវពុម្ពអក្សរខ្មែរផ្ទាល់ខ្លួន ហើយភ្ជាប់អក្សរដោយខ្លួនឯង។',
      'នៅលើ Windows សូមដំឡើង Windows Terminal 1.21 ឬថ្មីជាង ដែលពុម្ពអក្សរខ្មែរភ្ជាប់មកជាមួយត្រូវការ។',
      'ប្រើ terminal ទំនើបដែលគាំទ្រ Unicode៖ Kitty, WezTerm, Ghostty, iTerm2, Windows Terminal ឬ GNOME Terminal ទំនើប។',
      'ប្រាកដថា terminal ប្រើ locale UTF-8 ហើយថា theme របស់ shell ឬការកំណត់ tmux មិនកំពុងសរសេរជាន់លើពុម្ពអក្សររបស់ TUI។',
    ],
    docs: pickDocs('km', ['terminals']),
  },
  {
    id: 'issue-desktop-vscode-connection',
    title: 'VS Code extension ឬ Desktop រកមិនឃើញ Rayu ឬមិនអាចភ្ជាប់បាន',
    symptom:
      'editor ឬកម្មវិធី Desktop រាយការណ៍ថាមិនអាចភ្ជាប់ទៅ daemon របស់ Rayu ស្ពានចូលគណនីដាច់ ឬរកមិនឃើញ binary `rayu`។',
    steps: [
      'ដំឡើង CLI ឬទុកឱ្យ extension ទាញយក `rayu` ដោយស្វ័យប្រវត្តិ រួចពិនិត្យ `rayu version` ហើយចូលគណនីដោយ `rayu login`។ VS Code extension ត្រូវការ VS Code 1.106 ឬថ្មីជាង។',
      'ចាប់ផ្តើម VS Code ឬកម្មវិធី Desktop ឡើងវិញ។ ក្នុង VS Code សូមដំណើរការ "Rayucode: Runtime Doctor" ពី Command Palette។ daemon រួមដែលចាប់ផ្តើមដោយ CLI ឬ Desktop នឹងបង្ហាញជាម្ចាស់ Shared ដោយចេតនា។',
      'ក្នុង Desktop សូមបើក Settings → Connections & Daemon ដើម្បីពិនិត្យភាពយឺតយ៉ាវនៃ ping ហើយចាប់ផ្តើមឡើងវិញ ឬស្តារស្ពាន daemon។',
      'ពិនិត្យ socket របស់ daemon រួម៖ `$XDG_RUNTIME_DIR/rayu-api.sock` លើ Linux, `~/.rayu/runtime/` លើ macOS ឬ named pipe `\\\\.\\pipe\\rayu-api` លើ Windows។',
      'ប្រសិនបើប្រើផ្លូវ binary ផ្ទាល់ខ្លួន សូមកំណត់ `RAYU_BINARY=/path/to/rayu` ឬ `rayucode.binaryPath` ក្នុង VS Code។ ការចូលគណនីក្នុង CLI មិនធ្វើឱ្យ editor ចូលគណនីទេ ដូច្នេះសូមចូលគណនីនៅទីនោះផងដែរ។',
    ],
    docs: pickDocs('km', ['vscode', 'troubleshooting']),
  },
  {
    id: 'issue-remote-ssh-bridge',
    title: 'សេសសិន Remote SSH ឬ Web Bridge ឈប់ភ្ជាប់',
    symptom:
      'សេសសិន `rayu --ssh` ដាច់ភ្ជាប់ ឬសេសសិនដែលអ្នកភ្ជាប់ដោយ `/web-bridge` លែងបង្ហាញពេលបើក `/remote` ក្នុង Rayu Studio។',
    steps: [
      'ក្នុងសេសសិន CLI ឬ VS Code ដែលកំពុងដំណើរការ សូមពិនិត្យ និងចាប់ផ្តើម Web Bridge ឡើងវិញដោយ `/web-bridge status`, `/web-bridge` ឬ `/web-bridge off`។ សេសសិនត្រូវចូលគណនីជាមុនសិន។',
      'ភ្ជាប់ទៅម៉ាស៊ីនមេពីចម្ងាយឡើងវិញដោយ `rayu --ssh <alias> --remote-working-dir /srv/my-app`។ ប្រសិនបើ `rayu` លើម៉ាស៊ីនពីចម្ងាយស្ថិតក្រៅ `PATH` សូមបញ្ជូន `--ssh-binary /path/to/rayu`។',
      'ចូលគណនីលើម៉ាស៊ីនពីចម្ងាយ៖ ដំណើរការ `/login` ក្នុង SSH TUI ឬ `rayu login --no-browser` លើម៉ាស៊ីននោះ រួចបើកកូដ QR ឬ URL ដែលវាបង្ហាញ។',
      'ប្រសិនបើ daemon រួមជាប់គាំង សូមចាប់ផ្តើម ផ្ទុកឡើងវិញ ឬបញ្ឈប់វា៖ `rayu server start`, `rayu server reload` ឬ `rayu server stop --force`។',
      'សម្រាប់ឧបករណ៍ web ឬ mobile ដែលបានផ្គូផ្គង សូមពិនិត្យ ឬដកសិទ្ធិដោយ `rayu pair --list` និង `rayu pair --revoke <TARGET>` រួចផ្គូផ្គងឡើងវិញដោយ `rayu pair`។',
    ],
    docs: pickDocs('km', ['remote', 'cliReference']),
  },
  {
    id: 'issue-mcp-tool-missing',
    title: 'ម៉ាស៊ីនមេ MCP ឬឧបករណ៍របស់វាបាត់',
    symptom:
      'ម៉ាស៊ីនមេ MCP ដែលបានកំណត់មិនបង្ហាញ ឧបករណ៍របស់វាមិនត្រូវបានផ្តល់ឱ្យម៉ូដែល ឬម៉ាស៊ីនមេដែលការពារដោយ OAuth បដិសេធការតភ្ជាប់។',
    steps: [
      'មើលអ្វីដែល Rayu ឃើញ៖ `rayu mcp list` រាយម៉ាស៊ីនមេដែលបានកំណត់ និងស្ថានភាព auth មូលដ្ឋាន ហើយ `rayu mcp test <SERVER>` ភ្ជាប់ម្តង និងរាយឧបករណ៍របស់ម៉ាស៊ីនមេ។',
      'ប្រកាសម៉ាស៊ីនមេក្នុង `~/.rayu/mcp.json`, `./.mcp.json` ឬ `./.rayu/mcp.json` ក្រោមកូនសោ `mcpServers` (`servers` ក៏ត្រូវបានទទួលយកដែរ)។ ប្រភពក្រោយៗឈ្នះសម្រាប់ម៉ាស៊ីនមេឈ្មោះដូចគ្នា។',
      'សម្រាប់ម៉ាស៊ីនមេពីចម្ងាយដែលប្រើ OAuth សូមចូលគណនីដោយ `rayu mcp login <SERVER>`។ `rayu mcp test` មិនដែលចាប់ផ្តើម OAuth ទេ។',
      'ចាប់ផ្តើមសេសសិនថ្មីបន្ទាប់ពីបន្ថែមម៉ាស៊ីនមេ៖ schema ឧបករណ៍ត្រូវបានចាប់យកនៅពេលសេសសិនចាប់ផ្តើម ដូច្នេះម៉ាស៊ីនមេថ្មីលេចឡើងតែបន្ទាប់ពីចាប់ផ្តើមសេសសិនឡើងវិញ ហើយ `/refresh-model-list` ក៏មិនបន្ថែមវាដែរ។',
      '`rayu run` ផ្ទុក `~/.rayu/mcp.json` ដូច TUI ដែរ ដូច្នេះការដំណើរការ headless ទទួលបានឧបករណ៍ `mcp__*` ដូចគ្នា។',
    ],
    docs: pickDocs('km', ['mcp', 'cliReference']),
  },
]

export const FAQ_ISSUES: Record<FaqIssueLang, FaqIssue[]> = {
  en: FAQ_ISSUES_EN,
  km: FAQ_ISSUES_KM,
}

/** Absolute URL on the public site for a site-relative path. */
export function absoluteUrl(href: string): string {
  if (/^https?:\/\//i.test(href)) return href
  return `${SITE_URL}${href.startsWith('/') ? '' : '/'}${href}`
}

/**
 * A self-contained prompt for an AI assistant. It carries the issue, the
 * checks from the page, absolute docs links, and an environment checklist the
 * visitor fills in — nothing private is included.
 */
export function issuePrompt(issue: FaqIssue, lang: FaqIssueLang): string {
  const steps = issue.steps.map((step, i) => `${i + 1}. ${step}`).join('\n')
  const docs = issue.docs.map((doc) => `- ${doc.label}: ${absoluteUrl(doc.href)}`).join('\n')
  const page = `${SITE_URL}/faq#${issue.id}`

  if (lang === 'km') {
    return [
      'ខ្ញុំកំពុងមានបញ្ហា RayuCode ហើយចង់ឱ្យអ្នកជួយវិភាគ និងណែនាំដំណោះស្រាយ។',
      '',
      `បញ្ហា៖ ${issue.title}`,
      `រោគសញ្ញា៖ ${issue.symptom}`,
      '',
      'អ្វីដែលគួរពិនិត្យ និងសាកល្បង៖',
      steps,
      '',
      'ឯកសារ៖',
      docs,
      `ទំព័រសំណួរ-ចម្លើយ៖ ${page}`,
      '',
      'បរិស្ថានរបស់ខ្ញុំ (សូមបំពេញមុនផ្ញើ)៖',
      '- OS: <macOS / Linux / Windows>',
      '- RayuCode version: <លទ្ធផលពី `rayu version`>',
      '- Surface: <CLI ក្នុង terminal / Desktop app / VS Code extension>',
      '- សារកំហុសពិតប្រាកដ៖ <បិទភ្ជាប់នៅទីនេះ>',
      '',
      'Diagnose my RayuCode issue and give exact next steps/commands. សូមឆ្លើយជាភាសាខ្មែរ។',
      'កុំសុំ API key ពាក្យសម្ងាត់ ឬព័ត៌មានសម្ងាត់ផ្សេងៗ។',
    ].join('\n')
  }

  return [
    'I need help diagnosing a RayuCode issue. Please read the details below and help me fix it.',
    '',
    `Issue: ${issue.title}`,
    `Symptom: ${issue.symptom}`,
    '',
    'Checks and fixes to try:',
    steps,
    '',
    'Documentation:',
    docs,
    `FAQ page: ${page}`,
    '',
    'My environment (please fill in before sending):',
    '- OS: <macOS / Linux / Windows>',
    '- RayuCode version: <output of `rayu version`>',
    '- Surface: <CLI in the terminal / Desktop app / VS Code extension>',
    '- Exact error message: <paste it here>',
    '',
    'Diagnose my RayuCode issue and give exact next steps/commands.',
    'Do not ask for API keys, passwords, or other secrets.',
  ].join('\n')
}
