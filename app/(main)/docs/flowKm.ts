/**
 * Hand-written Khmer copy for the Field guide diagram picker.
 *
 * `FLOW_KM` translates every one of the 207 flow titles and summaries in
 * fieldGuide.json, keyed by the unchanged flow id — selection, `#<id>` deep
 * links and playback progress therefore survive a language switch. Commands,
 * flags, paths, endpoints, model ids, brands and numeric facts stay verbatim
 * in Latin script; the surrounding prose is native Khmer.
 *
 * Import this from client components only; it is plain data with no server
 * imports.
 */

export interface FlowCopyKm {
  title: string
  summary: string
}

/** Group headings shown in the picker's optgroups and stage badge. */
export const FLOW_GROUP_KM: Record<string, string> = {
  Setup: 'ការដំឡើង',
  Connect: 'ការតភ្ជាប់',
  Tools: 'ឧបករណ៍',
  Automation: 'ស្វ័យប្រវត្តិកម្ម',
  Account: 'គណនី',
  Workspace: 'កន្លែងការងារ',
  Media: 'មេឌៀ',
  Support: 'ជំនួយ',
}

/** Picker chrome labels (buttons, aria labels, notes). */
export const FLOW_PICKER_KM = {
  kicker: 'លំហូរដ្យាក្រាម',
  chooseFlow: 'ជ្រើសរើសលំហូរដ្យាក្រាម',
  previousFlow: 'លំហូរមុន',
  nextFlow: 'លំហូរបន្ទាប់',
  flowFallback: 'លំហូរ',
  fullscreen: 'ពេញអេក្រង់',
  exitFullscreen: 'ចាកចេញពីពេញអេក្រង់',
  playAnimation: 'ចាក់ចលនា',
  pauseAnimation: 'ផ្អាកចលនា',
  replay: 'ចាក់ឡើងវិញពីដើម',
  scrub: 'អូសពេលវេលាចលនា',
  playbackSpeed: 'ល្បឿនចាក់',
  motionNote:
    'ការបន្ថយចលនាត្រូវបានបើក ដូច្នេះកំពុងបង្ហាញស៊ុមចុងក្រោយ។ អូសបន្ទាត់ពេលវេលាដើម្បីមើលលំហូរមួយជំហានម្តងៗ។',
} as const

/** Live-region label: `Flow 3 of 18: ...`. */
export function pickerKmLive(index: number, total: number, title: string): string {
  return `លំហូរ ${index} ក្នុងចំណោម ${total}: ${title}`
}

/** Scrubber aria-valuetext: elapsed of total. */
export function pickerKmScrub(elapsed: string, total: string): string {
  return `${elapsed} ក្នុងចំណោម ${total}`
}

/** Playback state label keyed by the picker's stateKey. */
export const FLOW_STATE_KM: Record<'playing' | 'reduced' | 'paused', string> = {
  playing: 'កំពុងចាក់',
  reduced: 'ស៊ុមចុងក្រោយ',
  paused: 'ផ្អាក',
}

export const FLOW_KM: Record<string, FlowCopyKm> = {
  'install-overview': {
    title: 'ដំឡើង RayuCode',
    summary:
      'ដំឡើង RayuCode សម្រាប់ប្រព័ន្ធរបស់អ្នក ផ្ទៀងផ្ទាត់ checksum បើក terminal ថ្មី រួចដំណើរការ rayu version។',
  },
  version: {
    title: 'ពិនិត្យ និងធ្វើបច្ចុប្បន្នភាព RayuCode',
    summary:
      'ពិនិត្យកំណែដែលអ្នកកំពុងប្រើដោយ rayu version ធ្វើបច្ចុប្បន្នភាពដោយ rayu update ឬ /update ហើយប្តូរឆានែលនៅពេលចាំបាច់។',
  },
  'first-session': {
    title: 'ចាប់ផ្តើមវគ្គ terminal ដំបូងរបស់អ្នក',
    summary:
      'ចូលគណនី ដំណើរការ rayu ក្នុងគម្រោងរបស់អ្នក សួរសំណួរ យោងឯកសារដោយ @ និងប្រើ /plan មុននឹងកែប្រែ។',
  },
  'shared-engine': {
    title: 'របៀបដែល CLI, Desktop និង VS Code ចែករំលែក engine តែមួយ',
    summary:
      'កម្មវិធីទាំងបីប្រើ daemon rayu ក្នុងម៉ាស៊ីនតែមួយ ដោយចែករំលែកវគ្គ និងការកំណត់ ប៉ុន្តែរក្សាការចូលគណនីដោយឡែកពីគ្នា។',
  },
  'gateway-auth': {
    title: 'ចូលគណនីទៅ gateway របស់ Rayu',
    summary:
      'កំណែសាធារណៈប្រើ gateway.rayucode.com។ ចូលគណនីដោយគណនី Rayu ឬកំណត់ RAYU_API_KEY ពីផ្ទាំងគ្រប់គ្រង។',
  },
  'choose-model': {
    title: 'ជ្រើសរើសម៉ូដែល និងកំណត់កម្រិតការត្រិះរិះ',
    summary:
      'ស្វែងរក model id ដោយ rayu model list ប្តូរម៉ូដែលដោយ /model កំណត់ម៉ូដែលលំនាំដើម ហើយកែកម្រិតការត្រិះរិះ ឬគ្រប់គ្រងបរិបទ។',
  },
  'role-models': {
    title: 'កំណត់ម៉ូដែលសម្រាប់តួនាទីភ្នាក់ងារនីមួយៗ',
    summary:
      'ប្រើ [agents] ក្នុង config.toml ដើម្បីផ្តល់ម៉ូដែលដោយឡែកដល់ការងារ swarm, subagent, review, judge និង memory។',
  },
  'config-layers': {
    title: 'លំដាប់នៃការកំណត់ RayuCode',
    summary:
      'config.toml សកលកំណត់តម្លៃលំនាំដើម។ ការកំណត់គម្រោង /config និង flag របស់ CLI ជាន់លើវាសម្រាប់វិសាលភាព ឬការដំណើរការនោះ។',
  },
  'cli-commands': {
    title: 'ស្វែងយល់ក្រុមពាក្យបញ្ជា rayu',
    summary:
      'binary rayu តែមួយគ្រប់គ្រងការដំណើរការ headless, daemon, វគ្គពីចម្ងាយ, skills, MCP, memory, telemetry និងការធ្វើបច្ចុប្បន្នភាព។',
  },
  'slash-palette': {
    title: 'ស្វែងរកពាក្យបញ្ជា slash បានលឿន',
    summary:
      'វាយ / នៅ prompt ទទេក្នុង CLI, Desktop ឬ VS Code ដើម្បីស្វែងរក និងដំណើរការពាក្យបញ្ជាណាមួយដែលមាន។',
  },
  'review-commit': {
    title: 'ពិនិត្យ រក្សាទុក រួចធ្វើ commit ការផ្លាស់ប្តូរ',
    summary:
      'ប្រើ /changes និង /diff ដើម្បីពិនិត្យការកែប្រែ /keep ឬ /undo ដើម្បីទទួលយក ឬត្រឡប់វិញ រួចធ្វើ commit ជាក្រុមៗ។',
  },
  'v3-highlights': {
    title: 'អ្វីដែលផ្លាស់ប្តូរក្នុង RayuCode v3',
    summary:
      'កំណែ 3.0.0 ចេញជា binary Rust តែមួយ ជាមួយការទាញយកដែលបានផ្ទៀងផ្ទាត់ ឈុតពាក្យបញ្ជាថ្មី និងការកំណត់ជា TOML។',
  },
  api: {
    title: 'ប្រើកូនសោ API របស់ Rayu',
    summary:
      'ប្រើកូនសោតែមួយដើម្បីផ្ញើសំណើទៅម៉ូដែលណាមួយដែលកញ្ចប់របស់អ្នកអនុញ្ញាត។ ជ្រើសរើស endpoint តាមអ្វីដែលអ្នកចង់ធ្វើ។',
  },
  'api-key-setup': {
    title: 'បង្កើតកូនសោ API',
    summary:
      'នៅ Dashboard → API Keys បង្កើតកូនសោ ចម្លងវាម្តង នាំចេញជា RAYU_API_KEY រួចផ្ញើវាជា Bearer token។',
  },
  'api-request': {
    title: 'ធ្វើសំណើ API ដំបូងរបស់អ្នក',
    summary:
      'ចង្អុល client របស់អ្នកទៅ gateway រាយម៉ូដែលដោយ GET /v1/models ផ្ញើសំណើជជែក រួចពិនិត្យ /v1/credits។',
  },
  bug: {
    title: 'រាយការណ៍អំពី bug',
    summary:
      'ដំណើរការ /support និង rayu auth doctor --json ផ្ញើព័ត៌មានលម្អិតដោយ /feedback រួចផ្ញើអ៊ីមែលទៅជំនួយបើចាំបាច់។',
  },
  troubleshooting: {
    title: 'ដំណើរការការវិនិច្ឆ័យរហ័ស',
    summary:
      'ចាប់ផ្តើមដោយ rayu version, rayu auth status, rayu auth doctor --validate និង rayu api-bridge --help។',
  },
  'desktop-views': {
    title: 'ស្វែងយល់ពី RayuCode Desktop',
    summary:
      'របារខាងឆ្វេងប្តូររវាងវគ្គនៅ Home, lane Swarm ផ្ទាល់, Automations តាមកាលវិភាគ និង Changes សម្រាប់ diff របស់ git។',
  },
  'telemetry-data': {
    title: 'អ្វីដែល telemetry របស់ Rayu ប្រមូល',
    summary:
      'កំណែចេញផ្សាយផ្ញើរង្វាស់ការប្រើប្រាស់ លុះត្រាតែអ្នកជ្រើសមិនផ្ញើ។ កូដ prompt និងព័ត៌មានសម្ងាត់មិនដែលត្រូវបានផ្ញើទេ ហើយបញ្ជីសន្ទនាត្រូវការការយល់ព្រមជាមុន។',
  },
  'remote-bridges': {
    title: 'ជ្រើសរើសរបៀបពីចម្ងាយ ឬរបៀប bridge',
    summary:
      'តភ្ជាប់តាម SSH ប្រើ editor ដែលគាំទ្រ ACP ដំណើរការ Claude Code ឬ Claude Desktop តាមរយៈ Rayu ឬបើករង្វិល Ambient។',
  },
  'remote-ssh': {
    title: 'ដំណើរការវគ្គ terminal តាម SSH',
    summary:
      'ដំណើរការ TUI ក្នុងម៉ាស៊ីនអ្នកដោយ rayu --ssh ខណៈឯកសារ ឧបករណ៍ និងវេននៅតែលើម៉ាស៊ីនពីចម្ងាយ ទោះជាការតភ្ជាប់ដាច់ក៏ដោយ។',
  },
  'telegram-pairing': {
    title: 'ភ្ជាប់ RayuCode ជាមួយ Telegram',
    summary:
      'បើក daemon ដំណើរការ rayu telegram link ចុច Start ក្នុង Telegram រួចជ្រើសរើសវគ្គ និងអនុម័តឧបករណ៍ក្នុងជជែក។',
  },
  'vscode-workbench': {
    title: 'ប្រើ workbench RayuCode ក្នុង VS Code',
    summary:
      'ជជែកស្ថិតនៅ Secondary Sidebar ចំណែក Mission Control, Virtual Swarm និងការពិនិត្យ diff បើកជា tab ក្នុង editor។',
  },
  'vscode-engine': {
    title: 'ឱ្យ VS Code ដំឡើង engine របស់ Rayu',
    summary:
      'បើគ្មាន binary rayu ដែលត្រូវគ្នា ផ្នែកបន្ថែមនឹងទាញយកច្បាប់ចម្លងដែលផ្ទៀងផ្ទាត់ដោយ checksum ហើយធ្វើបច្ចុប្បន្នភាពវារៀងរាល់ម៉ោង។',
  },
  'buy-a-team-plan': {
    title: 'ទិញកញ្ចប់សម្រាប់ក្រុម',
    summary:
      'ការទិញកញ្ចប់ក្រុមបង្កើតជា pool រួម ហើយផ្លាស់ឥណទានផ្ទាល់ខ្លួនរបស់ម្ចាស់ដែលមិនទាន់ប្រើចូលទៅក្នុងនោះ។ សមាជិកចែករំលែកគ្នាជាលំនាំដើម។',
  },
  'when-a-team-plan-ends': {
    title: 'នៅពេលកញ្ចប់ក្រុមផុតកំណត់',
    summary:
      'កញ្ចប់ក្រុមមិនបន្តដោយស្វ័យប្រវត្តិទេ។ ពេលផុតកំណត់ បរិមាណអនុញ្ញាតនឹងត្រូវលុប ហើយឥណទានមិនទាន់ប្រើរបស់ម្ចាស់ត្រឡប់មកវិញ ចំណែកឥណទានបង់តាមការប្រើប្រាស់របស់ក្រុមនៅតែមាន។',
  },
  'how-a-request-is-paid': {
    title: 'របៀបដែលសំណើមួយត្រូវបានបង់ប្រាក់',
    summary:
      'ឥណទានកញ្ចប់ត្រូវប្រើមុន បន្ទាប់មកទើបប្រើឥណទានបង់តាមការប្រើប្រាស់។ បើទាំងពីរបូកគ្នាមិនគ្រប់សម្រាប់សំណើនោះ វាត្រូវបានបដិសេធមុននឹងចាប់ផ្តើមការងារ។',
  },
  'limits-on-hosted-traffic': {
    title: 'យល់ដឹងពីដែនកំណត់នៃការប្រើប្រាស់តាមរយៈ Rayu',
    summary:
      'ការប្រើប្រាស់តាមរយៈ Rayu ត្រូវកំណត់ដោយបរិមាណអនុញ្ញាតប្រចាំរយៈពេល វិនដូគ្រប់គ្រងចង្វាក់ចំណាយ ដែនកំណត់វេនប្រចាំថ្ងៃរបស់ Free និងដែនកំណត់ចំនួន stream ដែលដំណើរការក្នុងពេលតែមួយ។',
  },
  'how-a-turn-is-charged': {
    title: 'របៀបដែលវេនមួយត្រូវបានគិតថ្លៃ',
    summary:
      'Rayu ពិនិត្យសមតុល្យរបស់អ្នកមុនវេន រួចគិតថ្លៃតាមការប្រើប្រាស់ token ជាក់ស្តែងរបស់ provider ក្នុងចំណោមប្រភេទទាំងបួន មិនមែនតាមការប៉ាន់ស្មានទេ។',
  },
  'four-token-buckets': {
    title: 'របៀបដែលប្រភេទ token ទាំងបួនដំណើរការ',
    summary:
      'ការឆ្លើយតបនីមួយៗតាម Rayu គិតតម្លៃដាច់ដោយឡែកសម្រាប់ input ថ្មី output ការអាន cache និងការសរសេរ cache រួចបូកបញ្ចូលជាថ្លៃតែមួយ។',
  },
  'local-payment-activation': {
    title: 'របៀបដែលការទូទាត់ក្នុងស្រុកដំណើរការ',
    summary:
      'បង់ប្រាក់តាមវិធីក្នុងស្រុកដែលមានដូចជា KHQR។ កញ្ចប់ និងបង្កាន់ដៃនឹងបង្ហាញតែបន្ទាប់ពី RayuCode ផ្ទៀងផ្ទាត់ការទូទាត់របស់អ្នករួចប៉ុណ្ណោះ។',
  },
  'payment-help': {
    title: 'ទទួលជំនួយអំពីការទូទាត់',
    summary:
      'រូបថតអេក្រង់មិនអាចធ្វើឱ្យកញ្ចប់សកម្មបានទេ។ បើការទូទាត់ជាប់គាំង សូមទាក់ទងជំនួយជាមួយលេខបង្កាន់ដៃ និងលេខយោងនៃការទូទាត់។',
  },
  'send-and-steer-prompts': {
    title: 'ផ្ញើ ដាក់ជាជួរ ឬបង្វែរ prompt',
    summary:
      'ប្រើ Enter ដើម្បីផ្ញើ Shift+Enter សម្រាប់បន្ទាត់ថ្មី និង Ctrl+Tab ដើម្បីដាក់សារជាជួរ ឬបង្វែរវេនដែលកំពុងដំណើរការ។',
  },
  'permission-modes': {
    title: 'ជ្រើសរើសរបៀបអនុញ្ញាត',
    summary:
      'Shift+Tab ប្តូរជាវេនរវាង Ask, Auto-edit, Plan, Full Manage និង Orchestrator។ ច្រកការពារពាក្យបញ្ជាបំផ្លាញនៅតែអនុវត្ត ទោះក្នុងរបៀប Full Manage ក៏ដោយ។',
  },
  'recover-a-session': {
    title: 'បន្ត ត្រឡប់ក្រោយ ឬបំបែកវគ្គ',
    summary:
      'វគ្គត្រូវរក្សាទុកជាបន្តបន្ទាប់ពេលអ្នកធ្វើការ។ បន្តដោយ rayu --resume ត្រឡប់ក្រោយដោយ /rewind លុបការត្រឡប់ក្រោយនោះវិញ ឬបំបែកវគ្គដោយ /fork។',
  },
  'how-instructions-load': {
    title: 'របៀបដែលសេចក្តីណែនាំគម្រោងត្រូវបានផ្ទុក',
    summary:
      'ឯកសារណែនាំត្រូវផ្ទុកតាមលំដាប់នៅពេលចាប់ផ្តើមវគ្គ។ ឯកសារក្រោយៗបន្ថែមលើឯកសារមុនៗ ហើយឈ្នះនៅពេលច្បាប់ផ្ទុយគ្នា។',
  },
  'skill-locations': {
    title: 'កន្លែងដែល RayuCode ស្វែងរក skills',
    summary:
      'ថត skill ត្រូវបញ្ចូលគ្នាតាមលំដាប់ថេរ ហើយប្រភពក្រោយៗជាន់លើប្រភពមុនៗ នៅពេល skill ពីរមានឈ្មោះដូចគ្នា។',
  },
  'install-invoke-skill': {
    title: 'ដំឡើង និងហៅ skill',
    summary:
      'ដំឡើងពីកាតាឡុកដោយ rayu skills install ផ្ទុកឡើងវិញបើចាំបាច់ រួចហៅ skill ដោយវាយ /name។',
  },
  'plugin-bundle': {
    title: 'អ្វីខ្លះដែល plugin អាចវេចខ្ចប់',
    summary:
      'plugin វេចខ្ចប់ skills, ពាក្យបញ្ជា, ភ្នាក់ងារ និង MCP server ដើម្បីឱ្យក្រុមមួយអាចដំឡើង និងចែករំលែកលំហូរការងារតែមួយ។',
  },
  'mcp-config-sources': {
    title: 'កន្លែងដែលការកំណត់ MCP server ត្រូវបានផ្ទុក',
    summary:
      'ប្រភព JSON ចំនួនប្រាំមួយបញ្ចូលគ្នាតាមលំដាប់ ចាប់ពីការកំណត់ Rayu និង Claude រហូតដល់ឯកសារគម្រោង ហើយធាតុក្រោយៗឈ្នះនៅពេលឈ្មោះប៉ះគ្នា។',
  },
  'connect-remote-mcp': {
    title: 'តភ្ជាប់ MCP server ពីចម្ងាយ',
    summary:
      'ប្រកាស HTTP server ក្នុង mcp.json បន្ថែម header របស់វា ឬដំណើរការ rayu mcp login សាកល្បងវា រួចប្រើឧបករណ៍ mcp__ របស់វា។',
  },
  'headless-run-ci': {
    title: 'ដំណើរការ RayuCode ក្នុង CI',
    summary:
      'ការងារ GitHub Actions ដំឡើង rayu ដំណើរការ prompt headless មួយជាមួយ --json រួចបោះពុម្ពវាល .text។',
  },
  'editor-integrations': {
    title: 'ភ្ជាប់ RayuCode ទៅ editor របស់អ្នក',
    summary:
      'Desktop, VS Code, editor ដែលគាំទ្រ ACP និង bridge របស់ Claude ទាំងអស់ប្រើ daemon rayu ក្នុងម៉ាស៊ីន ហើយចែករំលែកវគ្គ និងការកំណត់។',
  },
  'fix-shift-enter': {
    title: 'ដោះស្រាយ Shift+Enter ក្នុង terminal',
    summary:
      'បើ Shift+Enter ផ្ញើ prompt សូមដំណើរការ /terminal-setup។ ក្នុង tmux សូមបើក extended keys ឬប្រើ Alt+Enter ជាជម្រើសបម្រុង។',
  },
  'media-endpoints': {
    title: 'ស្វែងរក endpoint មេឌៀរបស់ API',
    summary:
      'កូនសោ gateway តែមួយអាចប្រើ endpoint រូបភាព វីដេអូ សំឡេង ការបំប្លែងសំឡេងទៅអក្សរ realtime និង OCR នៅពេលកញ្ចប់របស់អ្នករួមបញ្ចូលពួកវា។',
  },
  'generate-image-flow': {
    title: 'បង្កើតរូបភាពតាម API',
    summary:
      'ជ្រើសរើសម៉ូដែលរូបភាព POST prompt ទៅ /v1/images/generations រួចរក្សាទុក URL ឬទិន្នន័យ base64 ដែលបានត្រឡប់មកវិញដោយខ្លួនអ្នក។',
  },
  'live-translation-handshake': {
    title: 'ចាប់ផ្តើមវគ្គបកប្រែផ្ទាល់',
    summary:
      'បង្កើត ticket ប្រើបានតែម្តងគត់អាយុ 30 វិនាទី បើក /v1/realtime ផ្ញើសំឡេង PCM16 ជាបន្ត រួចចាក់សំឡេងបកប្រែជាដុំៗដែលទទួលបាន។',
  },
  'batch-stt-transcribe': {
    title: 'បំប្លែងឯកសារសំឡេងទៅជាអក្សរ',
    summary:
      'ជ្រើសរើសម៉ូដែល stt_batch ផ្ទុកឯកសារជា multipart ទៅ /v1/audio/transcriptions រួចអានអត្ថបទដែលបានបំប្លែង។',
  },
  install: {
    title: 'ជ្រើសរើសវិធីដំឡើង RayuCode',
    summary:
      'ជ្រើសរើសរបៀបដែលអ្នកចង់ប្រើ RayuCode។ អ្នកត្រូវការតែមួយក្នុងចំណោមជម្រើសទាំងនេះប៉ុណ្ណោះ។',
  },
  'install-macos-linux': {
    title: 'ដំឡើងលើ macOS ឬ Linux',
    summary:
      'ដំណើរការ installer curl ពី rayucode.com/install វាផ្ទៀងផ្ទាត់ SHA256SUMS និងភ្ជាប់ ~/.local/bin/rayu ដោយមិនត្រូវការ Node ឬសិទ្ធិ root។',
  },
  'install-windows': {
    title: 'ដំឡើងលើ Windows',
    summary:
      'ដំណើរការ installer PowerShell វាផ្ទៀងផ្ទាត់ SHA256SUMS សរសេរ rayu.exe ក្រោម %LOCALAPPDATA%\\rayu និងបន្ថែម shim របស់វាទៅ PATH។',
  },
  'install-desktop': {
    title: 'ដំឡើង RayuCode Desktop',
    summary:
      'ដំឡើងកម្មវិធីដាច់ដោយឡែកដោយ shell script ការទាញយកផ្ទាល់ ឬ GitHub Releases។ វាដំណើរការលើ engine rayu ក្នុងម៉ាស៊ីនដែលចែករំលែកគ្នា។',
  },
  'install-vscode': {
    title: 'ដំឡើងផ្នែកបន្ថែម VS Code',
    summary:
      'ដំឡើង RayuCode.rayucode រួចចូលគណនីតាម VS Code។ វាសរសេរឯកសារចូលគណនីដោយខ្លួនឯង ប៉ុន្តែចែករំលែកវគ្គ MCP និងការកំណត់រួមគ្នា។',
  },
  'install-verify-release': {
    title: 'ផ្ទៀងផ្ទាត់ checksum នៃការចេញផ្សាយ',
    summary:
      'installer ពិនិត្យ SHA256SUMS ដោយស្វ័យប្រវត្តិ។ សម្រាប់ការទាញយកផ្ទាល់លើ Windows សូមប្រៀបធៀប hash របស់ឯកសារជាមួយ SHA256SUMS ជាមុនសិន។',
  },
  'install-path-fix': {
    title: 'ដោះស្រាយជម្លោះ PATH ក្រោយដំឡើង',
    summary:
      'ដាក់ ~/.local/bin មុន ~/.cargo/bin និងថត bin របស់ npm ហើយដកចេញ @rayu-dev/rayu-cli ដោយ npm uninstall -g។',
  },
  'install-binary-layout': {
    title: 'កន្លែងដែល RayuCode រក្សាទុកឯកសារ',
    summary:
      'Linux និង macOS ភ្ជាប់ ~/.local/bin/rayu ទៅ ~/.rayu/builds។ ការកំណត់ ឯកសារចូលគណនី និងវគ្គក៏ស្ថិតក្រោម ~/.rayu ដែរ។',
  },
  'install-prompt-shortcuts': {
    title: 'ប្រើផ្លូវកាត់របស់របារ prompt',
    summary:
      'ប្រើ @ ដើម្បីយោងឯកសារ ឬ symbol ប្រើ ! សម្រាប់ពិនិត្យ shell រហ័ស និង /btw សម្រាប់សំណួរពីចំហៀងដោយមិនធ្វើឱ្យខ្សែស្រឡាយមេច្របូកច្របល់។',
  },
  'install-build-from-source': {
    title: 'សង់ rayu ពីកូដដើម',
    summary:
      'Clone Choeng-Rayu/rayucode-v2 រួចដំណើរការ cargo build --release --bin rayu។ Desktop និង VS Code សង់ពី rayucode-app។',
  },
  'install-model-ids-cli': {
    title: 'ប្រើ model id ឱ្យច្បាស់លាស់',
    summary:
      'ផ្ញើ id ពេញលេញពី rayu model list ទៅ rayu --model។ ឈ្មោះខ្លីៗដូចជា sonnet ឬ opus នឹងត្រូវបានបដិសេធ។',
  },
  'install-login-headless': {
    title: 'ចូលគណនីតាម SSH ឬពេលគ្មាន browser',
    summary:
      'ដំណើរការ rayu login --no-browser បើក URL ដែលបានបង្ហាញ ឬស្កេនកូដ QR នៅលើឧបករណ៍ផ្សេង រួចពិនិត្យ rayu account status។',
  },
  'install-model-discovery': {
    title: 'ទទួលបានម៉ូដែលថ្មីដោយមិនបាច់ធ្វើបច្ចុប្បន្នភាព',
    summary:
      'ម៉ូដែលថ្មីរបស់កញ្ចប់បង្ហាញពីកាតាឡុក GET /v1/models ដែលបានឃ្លាំងទុក។ បើការផ្ទុកឡើងវិញបរាជ័យ Rayu រក្សាបញ្ជីចុងក្រោយដែលប្រើបាន។',
  },
  'install-logout-scopes': {
    title: 'ចាកចេញពីគណនីក្នុងកម្មវិធីមួយ ឬទាំងអស់',
    summary:
      'rayu logout លុបការចូលគណនីរបស់ CLI និងកាតាឡុកដែលឃ្លាំងទុក ចំណែក rayu logout rayu-api ដកចេញតែកូនសោ API ដែលបានរក្សាទុក។',
  },
  'install-model-by-workload': {
    title: 'ជ្រើសរើសម៉ូដែលសម្រាប់ការងារ',
    summary:
      'ផ្គូរផ្គងម៉ូដែលជាមួយការងារ៖ មួយលឿនសម្រាប់សរសេរកូដប្រចាំថ្ងៃ មួយជ្រៅសម្រាប់ bug ពិបាក និងមួយមានបរិបទវែងសម្រាប់ឃ្លាំងកូដធំ។',
  },
  'install-vision-attachments': {
    title: 'ភ្ជាប់រូបភាព និងឯកសារ',
    summary:
      'នៅពេលជ្រើសម៉ូដែល vision អ្នកអាចបិទភ្ជាប់រូបភាព អូសទម្លាក់វានៅលើ Desktop ឬ VS Code ឬយោងឯកសារណាមួយដោយ @path។',
  },
  'install-session-hibernation': {
    title: 'ដាក់វគ្គដែលគ្មានសកម្មភាពឱ្យ hibernate',
    summary:
      'វគ្គដែលគ្មានសកម្មភាពនឹងចូលរបៀប hibernate ក្រោយ 1800 វិនាទី។ អ្នកអាចជ្រើសរបៀប caches, transcript ឬ exit ហើយឧបករណ៍ដែលបានភ្ជាប់អាចទទួលការជូនដំណឹងលើទូរសព្ទបាន។',
  },
  'install-ambient-loop': {
    title: 'ដំណើរការ RayuCode នៅផ្ទៃខាងក្រោយជាមួយ Ambient',
    summary:
      'Ambient បិទជាលំនាំដើម។ នៅពេលបើក វាដំណើរការរៀងរាល់ 5–120 នាទី ផ្អាកពេលមានវគ្គកំពុងសកម្ម ហើយធ្វើការលើ branch ambient/។',
  },
  'operations-cli-isolated-daemon': {
    title: 'ដំណើរការ daemon ដាច់ដោយឡែក',
    summary:
      'ចាប់ផ្តើម rayu serve ជាមួយ --server-name និង --product រួចភ្ជាប់ client ដោយ rayu --socket ឬ rayu connect។',
  },
  'operations-cli-api-bridge-modes': {
    title: 'ដំណើរការ API bridge ក្នុងម៉ាស៊ីន',
    summary:
      'rayu api-bridge ផ្តល់សេវា API JSON-RPC ក្នុងម៉ាស៊ីនតាម socket ឬ stdio សម្រាប់ SDK, Desktop និង VS Code។',
  },
  'operations-cli-login-scripted': {
    title: 'ចូលគណនីពី script',
    summary:
      'ដំណើរការ rayu login --print-auth-url អនុម័តក្នុង browser រួចបញ្ចប់ដោយ --callback-url ឬ --auth-code។',
  },
  'operations-cli-pair-devices': {
    title: 'ភ្ជាប់ និងដកសិទ្ធិឧបករណ៍',
    summary:
      'ដំណើរការ rayu pair ដើម្បីបង្កើតកូដសម្រាប់ web ឬទូរសព្ទ rayu pair --list ដើម្បីមើលឧបករណ៍ និង --revoke ដើម្បីដកឧបករណ៍មួយចេញ។',
  },
  'operations-cli-companion-tools': {
    title: 'ប្រើពាក្យបញ្ជាជំនួយ Desktop',
    summary:
      'rayu dictate, transcript, browser, setup-hotkey និង menubar គ្រប់គ្រងការសរសេរតាមសំឡេង ការបញ្ចូលអក្សរ និងការជួយការងារលើ Desktop។',
  },
  'operations-slash-model-tuning': {
    title: 'កែសម្រួលម៉ូដែលក្នុងអំឡុងវគ្គ',
    summary:
      'ប្រើ /refresh-model-list, /effort, /fast, /model-status និង /usage ដើម្បីផ្ទុកបញ្ជីឡើងវិញ កែសម្រួល និងពិនិត្យម៉ូដែលកំពុងប្រើ។',
  },
  'operations-slash-autonomous-loops': {
    title: 'រក្សាការងារឱ្យដំណើរការជាមួយ task loop',
    summary:
      '/todos បង្ហាញការងារដែលនៅសល់ /poke បន្តការងារទាំងនោះ /improve និង /test ធ្វើការជារង្វិល ហើយ /overnight ត្រួតពិនិត្យការដំណើរការដ៏យូរ។',
  },
  'operations-slash-session-tools': {
    title: 'ស្វែងរក និងគ្រប់គ្រងវគ្គ',
    summary:
      'ប្រើ /active និង /back ដើម្បីរកការដំណើរការ /save ដើម្បីដាក់សញ្ញាសម្គាល់ /rename ដើម្បីដាក់ឈ្មោះ និង /transcript សម្រាប់ JSON ដើម។',
  },
  'operations-slash-side-panels': {
    title: 'បើកជជែកពីចំហៀង និងឧបករណ៍',
    summary:
      '/btw សួរសំណួរពីចំហៀង /observe ពិនិត្យឧបករណ៍ /splitview បង្ហាញជជែកស្របគ្នា ហើយ /cancel ឬ /fix គ្រប់គ្រងវេនមួយ។',
  },
  'operations-desktop-document-viewers': {
    title: 'មើលឯកសារជាមុនក្នុង RayuCode Desktop',
    summary:
      'កម្មវិធីមើលដែលមានស្រាប់បើក Markdown ដ្យាក្រាម slides spreadsheet Word PDF ទិន្នន័យ notebook និងមេឌៀបានដោយមិនចាកចេញពីកម្មវិធី។',
  },
  'operations-desktop-settings-sections': {
    title: 'ស្វែងយល់ពីការកំណត់របស់ Desktop',
    summary:
      'ការកំណត់ (Cmd/Ctrl+,) មានប្រាំមួយផ្នែក គ្របដណ្តប់គណនី រូបរាង សំឡេង ម៉ូដែល ការតភ្ជាប់ daemon និងផ្លូវកាត់។',
  },
  'operations-desktop-sign-in-flow': {
    title: 'របៀបដែល RayuCode Desktop ចូលគណនី',
    summary:
      'Desktop ប្រើ OAuth តាម browser ជាមួយការផ្លាស់ប្តូរ token តាម loopback ហើយរក្សាទុកការចូលគណនីដោយខ្លួនឯង ឬអាន RAYU_API_KEY ពី rayu.env។',
  },
  'operations-desktop-inspector-tabs': {
    title: 'ប្រើ Right Inspector',
    summary:
      'វគ្គនីមួយៗបើក tab សម្រាប់បរិបទ terminal ការផ្លាស់ប្តូរ preview និងឯកសារ ដើម្បីឱ្យអ្នកពិនិត្យការងារបានដោយមិនចាកចេញពីជជែក។',
  },
  'operations-desktop-shortcuts': {
    title: 'ផ្លូវកាត់ក្តារចុចរបស់ Desktop',
    summary:
      'ផ្លូវកាត់ប្តូររបៀបអនុញ្ញាត បើក terminal ក្នុង Inspector បើក/បិទ Side Chat បើកការកំណត់ ឬស្តារ pane ជជែកដែលបានបង្រួមវិញ។',
  },
  'operations-telemetry-status': {
    title: 'ពិនិត្យ ឬប្តូរការកំណត់ telemetry',
    summary:
      'rayu telemetry status រាយការណ៍ការកំណត់ដោយមិនបង្កើត ID។ ប្រើ enable, disable ឬ /telemetry ដើម្បីប្តូរវា។',
  },
  'operations-telemetry-hard-opt-out': {
    title: 'បិទ telemetry សម្រាប់គ្រប់ពាក្យបញ្ជា',
    summary:
      'កំណត់ RAYU_NO_TELEMETRY=1 ឬ DO_NOT_TRACK=1 ឬបង្កើតឯកសារ ~/.rayu/no_telemetry។ ទាំងនេះជាន់លើចំណូលចិត្តដែលបានរក្សាទុកគ្រប់ទីកន្លែង។',
  },
  'operations-telemetry-transcript-share': {
    title: 'ចែករំលែកបញ្ជីសន្ទនាដោយសុវត្ថិភាព',
    summary:
      'ការចែករំលែកបញ្ជីសន្ទនាត្រូវការការយល់ព្រមពីអ្នកជាមុន។ ព័ត៌មានសម្ងាត់ត្រូវបាត់បង់អត្តសញ្ញាណក្នុងម៉ាស៊ីនជាមុន ការផ្ទុកឡើងឈប់នៅ 8 MiB ហើយច្បាប់ចម្លងដែលរក្សាទុកផុតកំណត់ក្រោយ 30 ថ្ងៃ។',
  },
  'operations-fix-403-api-key': {
    title: 'ដោះស្រាយកំហុស 403 ពីកូនសោ API',
    summary:
      'កំហុស 403 ជាធម្មតាមានន័យថាកញ្ចប់ ឬ allowedModels បិទម៉ូដែលនោះ។ ពិនិត្យ rayu.env រួចសាកល្បង GET /v1/models ម្តងទៀតជាមួយកូនសោ។',
  },
  'operations-fix-auth-required': {
    title: 'ដោះស្រាយការចូលគណនីដែលផុតកំណត់',
    summary:
      'នៅពេលកម្មវិធីណាមួយប្រាប់ថាត្រូវការការផ្ទៀងផ្ទាត់អត្តសញ្ញាណ សូមចូលគណនីម្តងទៀតនៅទីនោះ។ កម្មវិធីនីមួយៗរក្សាឯកសារចូលគណនីរៀងៗខ្លួន។',
  },
  'operations-fix-daemon-connect': {
    title: 'ដោះស្រាយកំហុសការតភ្ជាប់ daemon',
    summary:
      'ពិនិត្យ rayu-api.sock ឬ pipe រួមជាមុនសិន រួចប្រើ Runtime Doctor ឬ Settings → Connections & Daemon។',
  },
  'operations-ssh-launch-flags': {
    title: 'ជ្រើសរើសអ្វីដែលដំណើរការតាម SSH',
    summary:
      'rayu --ssh រក្សា TUI នៅក្នុងម៉ាស៊ីនអ្នក ខណៈឯកសារ ឧបករណ៍ ព័ត៌មានសម្ងាត់ និងវេននៅតែលើម៉ាស៊ីនពីចម្ងាយដែលបានពី OpenSSH config របស់អ្នក។',
  },
  'operations-ssh-sign-in': {
    title: 'ចូលគណនីតាម SSH',
    summary:
      'ក្នុងវគ្គ SSH, /login រក្សាទុក token លើម៉ាស៊ីនពីចម្ងាយ ឬផ្តល់ជម្រើសនាំចូលតែម្តងដែលត្រូវការការបញ្ជាក់ច្បាស់ថា Yes។',
  },
  'operations-ssh-command-scope': {
    title: 'ដឹងពីពាក្យបញ្ជាដែលដំណើរការក្នុងម៉ាស៊ីនពេលប្រើ SSH',
    summary:
      'តាម SSH, /model, /git និង /compact ធ្វើសកម្មភាពលើម៉ាស៊ីនពីចម្ងាយ។ /theme នៅតែក្នុងម៉ាស៊ីនអ្នក ហើយពាក្យបញ្ជាដែលប្រើបានតែក្នុងម៉ាស៊ីនពីចម្ងាយត្រូវបានបិទ។',
  },
  'operations-claude-bridge-flags': {
    title: 'ភ្ជាប់ Claude Code ឬ Claude Desktop',
    summary:
      'បើក rayu --claude-code ឬ rayu --claude-app ដើម្បីប្រើកាតាឡុកម៉ូដែលរបស់ Rayu។ អាចផ្ញើ -m, -y ឬ flag ផ្សេងទៀតរបស់ Claude។',
  },
  'operations-claude-desktop-routing': {
    title: 'ជ្រើសរើសម៉ូដែលសម្រាប់ Claude Desktop',
    summary:
      'profile គ្រប់គ្រងរបស់ Rayu បំពេញចន្លោះចំនួនប្រាំដែលមិនមែន Claude ពី desktop_routes ហើយបញ្ជូនម៉ូដែល gateway ដែលមានឈ្មោះ Claude តាមដូចដើម។',
  },
  'operations-claude-guided-setup': {
    title: 'ដំឡើង Claude ពីក្នុង RayuCode',
    summary:
      'ប្រើ /claude-code ឬ /claude-desktop ដើម្បីបង្វែរតាម gateway ជាមួយ RAYU_API_KEY ឬបន្ថែម restore ដើម្បីត្រឡប់វិញ។',
  },
  'operations-vscode-shortcuts': {
    title: 'ផ្លូវកាត់ក្តារចុចក្នុង VS Code',
    summary:
      'ផ្លូវកាត់បើក RayuCode, Mission Control និង process ផ្ទៃខាងក្រោយ ឬបន្ថែមអ្វីដែលអ្នកកំពុងជ្រើសក្នុង editor ទៅបរិបទរបស់ RayuCode។',
  },
  'operations-vscode-settings': {
    title: 'កំណត់ផ្នែកបន្ថែម VS Code',
    summary:
      'ការកំណត់របស់ផ្នែកបន្ថែមគ្រប់គ្រងទីតាំងបើក ការផ្ញើស្វ័យប្រវត្តិ ប្រភេទ theme (ភ្លឺ/ងងឹត) ពណ៌សំខាន់ និងរបៀបអនុញ្ញាតលំនាំដើម។',
  },
  'operations-vscode-context-actions': {
    title: 'ផ្ញើបរិបទពី editor ទៅ RayuCode',
    summary:
      'ចុចកណ្តុរស្តាំលើអ្វីដែលបានជ្រើស សារ diagnostic ឬលទ្ធផល terminal ដើម្បីសុំឱ្យ RayuCode ពន្យល់ ជួសជុល រៀបចំរចនាសម្ព័ន្ធឡើងវិញ ឬបន្ថែម test។',
  },
  'operations-vscode-review-commands': {
    title: 'ពិនិត្យការផ្លាស់ប្តូរក្នុង VS Code',
    summary:
      'ពាក្យបញ្ជា RayuCode បើកការពិនិត្យ diff ផ្តោតលើ Source Control ពិនិត្យ working tree ព្រាងសារ commit ឬបើក terminal។',
  },
  'services-rotate-api-key-grace': {
    title: 'បង្វិលកូនសោ API ដោយមិនធ្វើឱ្យអ្នកហៅប្រើបែកបាក់',
    summary:
      'ការបង្វិលបង្កើត secret ថ្មី។ កំណត់រយៈពេលអនុគ្រោះរហូតដល់ 7 ថ្ងៃ ដើម្បីឱ្យអ្នកហៅប្រើអាចប្តូរទាន់ពេលមុនកូនសោចាស់លែងដំណើរការ។',
  },
  'services-gateway-error-codes': {
    title: 'យល់ដឹងពីកំហុស HTTP របស់ gateway',
    summary:
      'ចាប់ផ្តើមពីលេខកូដស្ថានភាព។ វាប្រាប់អ្នកថាគួរពិនិត្យសំណើ កូនសោ API ដែនកំណត់ការប្រើប្រាស់ ឬសេវាកម្ម។',
  },
  'services-429-limit-reasons': {
    title: 'អានមូលហេតុនៃកំហុស 429 (ដែនកំណត់អត្រា)',
    summary:
      'មូលហេតុក្នុងកំហុស 429 បញ្ជាក់ពីដែនកំណត់ជាក់លាក់៖ ចំនួនសំណើក្នុងមួយនាទីរបស់កូនសោ ដែនកំណត់ឥណទាន ការគ្រប់គ្រងចង្វាក់ប្រចាំសប្តាហ៍ វេនប្រចាំថ្ងៃ ឬចំនួនដំណើរការក្នុងពេលតែមួយ។',
  },
  'services-model-fallback-loop': {
    title: 'ប្តូរទៅម៉ូដែលផ្សេងនៅក្នុង client របស់អ្នក',
    summary:
      'Rayu គ្មានអ្នកបង្វែរម៉ូដែលស្វ័យប្រវត្តិទេ។ ស្ទាក់ចាប់ APIStatusError សាកល្បង model id បន្ទាប់ជាមួយកូនសោដដែល ហើយបរាជ័យបើគ្មានមួយណាដំណើរការ។',
  },
  'services-openai-sdk-quirks': {
    title: 'ជៀសវាងកំហុសសំណើរបស់ OpenAI SDK',
    summary:
      'លើផ្លូវ OpenAI រូបភាពត្រូវតែជា data URI base64, max_tokens មានតម្លៃលំនាំដើម 4096 ហើយ n លើសពី 1, seed ឬ logprobs នឹងត្រឡប់ 400។',
  },
  'services-gateway-wire-formats': {
    title: 'ជ្រើសរើសផ្លូវ OpenAI ឬ Anthropic',
    summary:
      'កូនសោតែមួយដំណើរការជាមួយ OpenAI នៅ /v1/chat/completions និង Anthropic នៅ /v1/messages ឬ /anthropic/v1/messages។',
  },
  'services-response-cost-fields': {
    title: 'ស្វែងរកទិន្នន័យថ្លៃក្នុងការឆ្លើយតប API',
    summary:
      'ការឆ្លើយតប Anthropic រួមមាន object rayu ចំណែកការឆ្លើយតប OpenAI មាន block usage។ GET /v1/credits គឺជាសមតុល្យផ្លូវការ។',
  },
  'services-model-list-fields': {
    title: 'អានវាលនានាក្នុងកាតាឡុកម៉ូដែល',
    summary:
      'ធាតុនីមួយៗក្នុង /v1/models រាយ id ការពិពណ៌នា ការគាំទ្រការត្រិះរិះ រូបភាព ឧបករណ៍ និងទំហំបរិបទ។ សូមផ្ញើ id តាមដូចដើម។',
  },
  'services-vision-image-input': {
    title: 'ផ្ញើរូបភាពទៅម៉ូដែល vision',
    summary:
      'ម៉ូដែល vision ទទួលរូបភាពតែជា data URI base64 ប៉ុណ្ណោះ។ តំណរូបភាពពីចម្ងាយបរាជ័យ ហើយម៉ូដែលសម្រាប់តែអក្សរត្រឡប់ 400។',
  },
  'services-credit-metadata-endpoints': {
    title: 'ពិនិត្យទិន្នន័យគណនីដោយមិនបាត់ឥណទាន',
    summary:
      '/v1/credits, /v1/_whoami, /v1/_entitlements និង /v1/credits/topup/quote ជាការហៅឥតគិតថ្លៃសម្រាប់តែអានប៉ុណ្ណោះ។',
  },
  'services-switch-telegram-session': {
    title: 'ប្តូរវគ្គពី Telegram',
    summary:
      'ផ្ញើ /sessions ចុចលើវគ្គដែលអ្នកចង់បាន ហើយការជជែកនឹងប្តូរទៅវាភ្លាមៗដោយមិនបាច់ភ្ជាប់ឡើងវិញ។',
  },
  'services-telegram-disconnect': {
    title: 'ផ្តាច់ Telegram ឱ្យបានស្អាត',
    summary:
      'ដំណើរការ rayu telegram disconnect ពី shell ឬផ្ញើ /stop ក្នុងជជែក។ បន្ថែម --local-only បើមិនអាចទាក់ទង server បាន។',
  },
  'services-telegram-botfather': {
    title: 'ប្រើ bot Telegram ផ្ទាល់ខ្លួន',
    summary:
      'បង្កើត bot ជាមួយ @BotFather ដំណើរការ rayu telegram link --botfather រួចបិទភ្ជាប់ token នៅ prompt ដែលលាក់ ឬតាម stdin។',
  },
  'services-telegram-approvals': {
    title: 'អនុម័តឧបករណ៍ពី Telegram',
    summary:
      'ការហៅឧបករណ៍នីមួយៗពី Telegram រង់ចាំចម្លើយ Allow ឬ Deny ក្នុងជជែក។ ក្រោយពីពីរនាទី ភាពស្ងាត់ត្រូវរាប់ថាជាការបដិសេធ។',
  },
  'services-telegram-media': {
    title: 'ផ្ញើមេឌៀតាម Telegram',
    summary:
      'រូបថត និងឯកសារដែលផ្ញើទៅជជែកក្លាយជាបរិបទរបស់វេន រួមទាំង album ដល់ទៅ 10 ផងដែរ។ ភ្នាក់ងារអាចផ្ញើមេឌៀត្រឡប់មកវិញបន្ទាប់ពីអ្នកអនុម័ត។',
  },
  'services-telegram-state-files': {
    title: 'កន្លែងដែល Telegram រក្សាទុកស្ថានភាព',
    summary:
      'ក្នុង ~/.rayu/ ឯកសារ telegram-remote.json ផ្ទុកតំណភ្ជាប់ ជាមួយឯកសារ cursor និង poll-lock នៅជាប់គ្នា ដើម្បីបន្តទទួលការធ្វើបច្ចុប្បន្នភាពដោយសុវត្ថិភាព។',
  },
  'services-telegram-troubleshooting': {
    title: 'ដោះស្រាយជជែក Telegram ស្ងាត់ឈឹង',
    summary:
      'បើជជែកស្ងាត់ទៅ សូមដំណើរការ rayu telegram status ហើយពិនិត្យ daemon កូដ 10 នាទី ជជែកផ្ទាល់ខ្លួន និងការអនុម័តដែលកំពុងរង់ចាំ។',
  },
  'services-telegram-remote-uninstall': {
    title: 'បើកការដកដំឡើងពីចម្ងាយតាម Telegram',
    summary:
      'ការដកដំឡើងពីចម្ងាយបិទជាលំនាំដើម។ នៅពេលបើកហើយ /uninstall ត្រូវការឈ្មោះឧបករណ៍ និងកូដបញ្ជាក់។',
  },
  'services-owner-credit-rules': {
    title: 'របៀបដែលឥណទានរបស់ម្ចាស់ផ្លាស់ទៅក្រុម',
    summary:
      'មានតែឥណទានរបស់ម្ចាស់ទេដែលផ្លាស់ចូលកញ្ចប់ក្រុម។ ទំព័រទូទាត់បង្ហាញជាមុន ការសាកល្បងម្តងទៀតមិនអាចគុណទ្វេឡើយ ហើយឥណទានដែលមិនបានប្រើត្រូវត្រឡប់មកវិញ។',
  },
  'services-team-remove-delete': {
    title: 'លុបក្រុមដោយសុវត្ថិភាព',
    summary:
      'ការលុបក្រុមនឹងដកសិទ្ធិកៅអី និងតំណភ្ជាប់ចូលក្រុម រក្សាវិក្កយបត្រទុក ហើយត្រឡប់ឥណទានដែលម្ចាស់បានផ្ទេរតែមិនទាន់ប្រើមកវិញ។',
  },
  'services-team-member-billing-choice': {
    title: 'ជ្រើសរើសអ្នកដែលបង់ថ្លៃសម្រាប់សំណើរបស់អ្នក',
    summary:
      'សមាជិកម្នាក់ៗជ្រើសរើសរវាង pool រួមរបស់ក្រុម ឬកញ្ចប់ និងឥណទានបង់តាមការប្រើប្រាស់ផ្ទាល់ខ្លួន។ គ្មានអ្នកគ្រប់គ្រងណាអាចប្តូររឿងនេះជំនួសអ្នកផ្សេងបានទេ។',
  },
  'services-team-join-flow': {
    title: 'ចូលរួមក្រុម',
    summary:
      'តំណចូលរួមគ្រាន់តែចាប់ផ្តើមសំណើដែលអ្នកគ្រប់គ្រងត្រូវអនុម័ត។ គណនី Google ដែលប្រើ domain របស់ក្រុមហ៊ុនអាចចូលរួមដោយស្វ័យប្រវត្តិ។',
  },
  'services-team-buy-payg': {
    title: 'ទិញឥណទានបង់តាមការប្រើប្រាស់សម្រាប់ក្រុម',
    summary:
      'ទិញឥណទានបង់តាមការប្រើប្រាស់ពីទំព័រក្រុម សម្រាប់ទាំងអស់គ្នា ឬសមាជិកម្នាក់។ វាមិនផុតកំណត់ទេ ហើយត្រូវប្រើបន្ទាប់ពីឥណទានកញ្ចប់អស់។',
  },
  'services-team-quota-split': {
    title: 'របៀបដែលកូតាក្រុមត្រូវបែងចែក',
    summary:
      'កូតាដំបូងបែងចែក pool ស្មើៗគ្នា។ សមាជិកថ្មីចូលរួមដោយមិនកាត់បន្ថយចំណែករបស់អ្នកដែលមានស្រាប់។ អ្នកគ្រប់គ្រងអាចកែប្រែ ឬកំណត់កូតាទៅសូន្យ។',
  },
  'services-team-renew-early': {
    title: 'បន្តកញ្ចប់ក្រុមមុនកាលកំណត់',
    summary:
      'ការបន្តកញ្ចប់ក្រុមដែលនៅសកម្ម នឹងលីឥណទានកញ្ចប់ដែលមិនទាន់ប្រើទៅកាន់រយៈពេលថ្មី ហើយបន្ថែមបរិមាណអនុញ្ញាតថ្មីលើវា។',
  },
  'services-plan-ladder-inheritance': {
    title: 'របៀបដែលកញ្ចប់ទទួលមរតកមុខងារ',
    summary:
      'កម្រិតដែលបង់ប្រាក់នីមួយៗរក្សាមុខងារ និងម៉ូដែលដែល Rayu ផ្តល់ជូនទាំងអស់ពីកម្រិតក្រោម ដូច្នេះ Team ទទួលមរតកពី Max។ ចំណែកឥណទានមិនដែលទទួលមរតកទេ។',
  },
  'services-turn-pacing-off': {
    title: 'បិទការគ្រប់គ្រងចង្វាក់ចំណាយដោយសុវត្ថិភាព',
    summary:
      'កញ្ចប់ Basic ឡើងទៅអាចបិទការគ្រប់គ្រងចង្វាក់ ដើម្បីប្រើបរិមាណអនុញ្ញាតប្រចាំរយៈពេលទាំងអស់ភ្លាមៗ។ វាមិនបន្ថែមឥណទានទេ ហើយការប្រើប្រាស់នៅតែត្រូវរាប់បញ្ចូល។',
  },
  'services-pacing-caps': {
    title: 'របៀបដែលការគ្រប់គ្រងចង្វាក់របស់កញ្ចប់បង់ប្រាក់ដំណើរការ',
    summary:
      'កញ្ចប់បង់ប្រាក់គ្រប់គ្រងចង្វាក់ការចំណាយដោយថវិកាប្រចាំសប្តាហ៍ដែលកំណត់ឡើងវិញរៀងរាល់ថ្ងៃចន្ទ 00:00 UTC និងវិនដូ 5 ម៉ោងរមៀលដែលមានតម្លៃ 5% នៃថវិកានោះ។',
  },
  'services-limit-refusals': {
    title: 'អ្វីដែលត្រូវធ្វើនៅពេលសំណើត្រូវបានបដិសេធ',
    summary:
      'ការបដិសេធនីមួយៗប្រាប់ពីដំណោះស្រាយ៖ សុំកញ្ចប់ក្រុមពីម្ចាស់ រង់ចាំវិនដូចង្វាក់ ឬបិទ stream មួយក្នុងចំណោម 50។',
  },
  'services-model-rate-comparison': {
    title: 'ប្រៀបធៀបអត្រាម៉ូដែលដែល Rayu ផ្តល់ជូន',
    summary:
      'អត្រាក្នុង 1M token៖ DeepSeek V4 Flash input 330 និង cached 33; V4 Pro 1,000 និង 100; LongCat 2.0 input 500 និង output 2,000។',
  },
  'services-worked-charge-example': {
    title: 'ឧទាហរណ៍៖ វេនមួយចំណាយ 30 ឥណទាន',
    summary:
      'សំណើនេះចំណាយ 30 ឥណទាន៖ 20 សម្រាប់ input ថ្មី 8 សម្រាប់ input ដែលបាន cache និង 2 សម្រាប់ការឆ្លើយតប។',
  },
  'services-cache-read-pricing': {
    title: 'ហេតុអ្វីការអានពី cache មានតម្លៃថោកជាង',
    summary:
      'ការជជែកផ្ញើការសន្ទនាទាំងមូលឡើងវិញរាល់វេន ប៉ុន្តែ token នៃផ្នែកដើមដែលបាន cache គិតថ្លៃត្រឹមមួយភាគដប់នៃអត្រា input។',
  },
  'services-credit-precision': {
    title: 'របៀបដែលឥណទានត្រូវបានបង្គត់',
    summary:
      "ឥណទានតាមដានរហូតដល់ប្រាំមួយខ្ទង់ទសភាគ ហើយបង្គត់ពាក់កណ្តាលឡើងលើ៖ ពាក្យ 'hi' ប្រើ 28 token ចំណាយប្រហែល 0.0092 ឥណទាន ដូច្នេះផលបូកសរុបគឺពិតប្រាកដ។",
  },
  'services-never-charged': {
    title: 'អ្វីដែលមិនដែលត្រូវគិតថ្លៃ',
    summary:
      'សំណើដែលត្រូវបដិសេធ ឬបរាជ័យមិនចំណាយអ្វីទេ ការប៉ាន់ស្មានមិនដែលត្រូវគិតថ្លៃ ហើយការសាកល្បងម្តងទៀតក៏មិនត្រូវគិតថ្លៃពីរដងដែរ។',
  },
  'services-manual-renewal': {
    title: 'បន្តការជាវដោយដៃ',
    summary:
      'ការជាវដែលទិញដោយការទូទាត់ក្នុងស្រុកមិនដែលបន្តដោយស្វ័យប្រវត្តិទេ។ ពេលវាផុតកំណត់ សូមជ្រើសរើសកញ្ចប់ ហើយបង់ប្រាក់ម្តងទៀតដើម្បីទទួលបានសិទ្ធិប្រើប្រាស់ដែលបានបង់ប្រាក់វិញ។',
  },
  'services-receipt-records': {
    title: 'អ្វីដែលបង្កាន់ដៃរបស់អ្នកកត់ត្រា',
    summary:
      'ការទូទាត់ដែលបានផ្ទៀងផ្ទាត់នីមួយៗទទួលបានបង្កាន់ដៃតែមួយគត់ ដែលរាយកញ្ចប់ ចំនួនទឹកប្រាក់ ការបញ្ចុះតម្លៃ ឥណទាន វិធីទូទាត់ លេខយោង និងរយៈពេល។',
  },
  'services-checkout-price-lock': {
    title: 'តម្លៃនៅពេលទូទាត់ត្រូវបានកំណត់រួច',
    summary:
      'តម្លៃ និងអត្ថប្រយោជន៍ដែលបង្ហាញនៅពេលទូទាត់ អនុវត្តចំពោះការទិញនោះ។ RayuCode អាចផ្លាស់ប្តូរកញ្ចប់ ឬតម្លៃសម្រាប់ការទិញនាពេលអនាគត។',
  },
  'services-refund-review': {
    title: 'របៀបដែលសំណើសងប្រាក់វិញត្រូវបានពិនិត្យ',
    summary:
      'ការសងប្រាក់វិញត្រូវបានពិនិត្យពីករណីមួយទៅករណីមួយ។ ការទូទាត់ស្ទួន និងកំហុសដែលបានផ្ទៀងផ្ទាត់ត្រូវបានស៊ើបអង្កេត ដោយគ្មានកាលកំណត់ថេរសម្រាប់ការសងប្រាក់វិញទេ។',
  },
  'services-promo-codes': {
    title: 'ប្រើកូដបញ្ចុះតម្លៃ',
    summary:
      'បញ្ចូលកូដត្រឹមត្រូវនៅពេលទូទាត់។ ការបញ្ចុះតម្លៃរបស់វាអនុវត្តចំពោះការទិញនោះ ហើយមិនធានាតម្លៃនៅពេលបន្តក្រោយទេ។',
  },
  'sessions-uninstall-cli': {
    title: 'ដកដំឡើង CLI',
    summary:
      'ដកចេញ ~/.local/bin/rayu និង ~/.rayu/builds។ លុប ~/.rayu និង ~/.config/rayucode ដើម្បីលុបបំបាត់វគ្គ ការចូលគណនី និងការកំណត់។',
  },
  'sessions-viewport-keys': {
    title: 'រំកិល និងចម្លងលទ្ធផលជជែក',
    summary:
      'PageUp និង PageDown រំកិលជជែក Alt+S កាន់កន្លែងរបស់អ្នកខណៈកំពុង streaming Alt+Y ជ្រើសរើស ហើយ Ctrl+A ចម្លងអ្វីដែលកំពុងបង្ហាញ។',
  },
  'sessions-draft-editing': {
    title: 'កែសម្រួល prompt បានលឿនជាង',
    summary:
      'Ctrl+S រក្សាទុក ឬស្តារ draft Ctrl+R ស្វែងរកក្នុងប្រវត្តិឆ្លងកាត់វគ្គ Ctrl+X កាត់បន្ទាត់ ហើយ Ctrl+U លុបវាចោល។',
  },
  'sessions-esc-rewind-quit': {
    title: 'ផ្អាក ត្រឡប់ក្រោយ ឬចាកចេញ',
    summary:
      'Esc បញ្ឈប់វេនដែលកំពុង streaming ឬបើកការត្រឡប់ក្រោយនៅ prompt ទទេ។ ការចាកចេញពី TUI បន្សល់ការងារ daemon នៅផ្ទៃខាងក្រោយឱ្យបន្តដំណើរការ។',
  },
  'sessions-destructive-gate': {
    title: 'យល់ដឹងពីច្រកការពារពាក្យបញ្ជាបំផ្លាញ',
    summary:
      'ទោះក្នុងរបៀប Full Manage ក៏ដោយ លំនាំ shell គ្រោះថ្នាក់ដូចជា rm -rf /, git reset --hard និងការបង្ខំ push ត្រូវឆ្លងកាត់ច្រកការពារដែលមានស្រាប់ក្នុងកម្មវិធី។',
  },
  'sessions-plan-goal': {
    title: 'សុំផែនការមុននឹងកែប្រែ',
    summary:
      'វាយ /plan <goal> ក្នុងអំឡុងជជែក ដើម្បីទទួលបានកាតផែនការដែលមានរចនាសម្ព័ន្ធ អ្នកអាចពិនិត្យមុននឹងត្រឡប់ទៅអនុវត្ត។',
  },
  'sessions-repo-guardrails': {
    title: 'អនុវត្តច្បាប់ឃ្លាំងកូដដោយ hook',
    summary:
      'hook pre_tool អនុញ្ញាតឱ្យអ្នកទប់ស្កាត់ការកែប្រែ .env ឬ prod/ បដិសេធ dependency ដែលមិនបានអនុម័ត ឬទាមទារឱ្យ lint ជាប់។',
  },
  'sessions-ambient-permissions': {
    title: 'ពិនិត្យការអនុញ្ញាតរបស់ Ambient',
    summary:
      'ការដំណើរការ Ambient នៅផ្ទៃខាងក្រោយដាក់ការអនុម័តឧបករណ៍របស់ពួកវាក្នុងជួរ។ ពិនិត្យ និងឆ្លើយតបដោយពាក្យបញ្ជា rayu permissions។',
  },
  'sessions-fork-or-transfer': {
    title: 'បំបែក ផ្ទេរ ឬផ្លាស់ទីវគ្គ',
    summary:
      'ប្រើ /fork សម្រាប់ច្បាប់ចម្លងដែលមិនប៉ះពាល់ /transfer សម្រាប់បរិបទដែលបានបង្រួម និង todo ដែលនៅបើក ឬ rayu cloud fork ដើម្បីផ្លាស់ទីវា។',
  },
  'sessions-compaction-modes': {
    title: 'ជ្រើសរើសរបៀបបង្រួមការសន្ទនា',
    summary:
      'Reactive បង្រួមនៅពេលបរិបទពេញ 80% proactive ពិនិត្យការកើនឡើងមើលទៅមុខ 15 វេន ហើយ semantic បង្រួមនៅពេលប្រធានបទប្តូរ។',
  },
  'sessions-context-inspect': {
    title: 'ពិនិត្យបរិបទដោយ /context',
    summary:
      '/context បង្ហាញ prompt ដែលបានដំឡើងរួច ឧបករណ៍ដែលបង្ហាញ សារសកម្ម និងការប្រើប្រាស់វិនដូ ដោយមិនដំណើរការ inference។',
  },
  'sessions-session-files': {
    title: 'កន្លែងដែលវគ្គត្រូវបានរក្សាទុក',
    summary:
      'វគ្គនីមួយៗជាឯកសារ JSON មួយក្រោម ~/.rayu/sessions/ ដែលមានបញ្ជីសន្ទនា ថត provider ម៉ូដែល ឈ្មោះ និងស្ថានភាពរបស់វា។',
  },
  'sessions-instruction-content': {
    title: 'អ្វីដែលគួរដាក់ក្នុង AGENTS.md',
    summary:
      'ដាក់ពាក្យបញ្ជាដែលមិនសូវច្បាស់ កំណត់សម្គាល់ស្ថាបត្យកម្ម វិន័យក្នុងឃ្លាំងកូដ និងច្បាប់រចនាប័ទ្មខ្លីៗក្នុង AGENTS.md។ រំលងអ្វីដែល Rayu អាចរកឃើញដោយខ្លួនឯង។',
  },
  'sessions-prompt-overlays': {
    title: 'បន្ថែម prompt overlay',
    summary:
      'ឯកសារ overlay ស្រេចចិត្តចំនួនពីរបន្ថែមអត្ថបទទៅ system prompt ដោយមិនក្លាយជាច្បាប់។ symlink ទៅឯកសារតែមួយនឹងផ្ទុកតែម្តងគត់។',
  },
  'sessions-memory-cli': {
    title: 'គ្រប់គ្រងអង្គចងចាំស្វ័យប្រវត្តិដែលត្រូវបានរំលឹក',
    summary:
      'ប្រើ rayu memory ដើម្បីពិនិត្យស្ថិតិ ត្រង ឬស្វែងរកកំណត់សម្គាល់ និងនាំចេញ ឬនាំចូលឃ្លាំងទិន្នន័យក្រោម ~/.rayu/memory។',
  },
  'sessions-memory-suffix': {
    title: 'របៀបដែលអង្គចងចាំដែលបានរំលឹកចូលក្នុងវេន',
    summary:
      'តាមលំនាំដើម អង្គចងចាំដែលបានរំលឹកត្រូវបន្ថែមទៅសំណើ ប៉ុន្តែមិនចូលក្នុងបញ្ជីសន្ទនាដែលរក្សាទុកទេ។ កំណត់ persist_memory_injections ដើម្បីរក្សាវាទុក។',
  },
  'sessions-where-rules-go': {
    title: 'ជ្រើសរើសកន្លែងដែលច្បាប់គួរនៅ',
    summary:
      'ដាក់ច្បាប់សម្រាប់ម៉ូដែលក្នុង AGENTS.md ឬ RAYU.md។ ដាក់ឥរិយាបថ TUI, hooks និងការកំណត់ឧបករណ៍ក្នុង config.toml។',
  },
  'sessions-skill-anatomy': {
    title: 'របៀបដែល skills ត្រូវបានផ្ទុក',
    summary:
      'Rayu អានតែ frontmatter របស់ SKILL.md ពេលចាប់ផ្តើម។ តួអត្ថបទត្រូវផ្ទុកនៅពេល skill ដំណើរការ ដូច្នេះ skill ដែលមិនប្រើស៊ីធនធានស្ទើរតែគ្មាន។',
  },
  'sessions-skill-vs-instruction': {
    title: 'skill ឬឯកសារណែនាំ?',
    summary:
      'ច្បាប់ខ្លីៗដែលត្រូវការគ្រប់វេនគួរដាក់ក្នុង AGENTS.md ចំណែកនីតិវិធីច្រើនជំហានដែលដំណើរការតែពេលធ្វើការងារជាក់លាក់គួរដាក់ក្នុង skill។',
  },
  'sessions-skill-install-options': {
    title: 'ដំឡើង skill មួយ ឬកំណត់វាឱ្យប្រើក្នុងគម្រោងតែមួយ',
    summary:
      'rayu skills អាចដំឡើង skill មួយពីឃ្លាំងកូដ GitHub បន្ថែមវាទៅគម្រោងដោយ --project ឬបិទ ហើយបើកវាឡើងវិញ។',
  },
  'sessions-skill-invocation': {
    title: 'ហៅ skill មួយ',
    summary:
      'ដំណើរការ skill ពីម៉ឺនុយ / ដោយពិពណ៌នាការងារ ពី /skills ឬតាមឧបករណ៍ skill_manage។',
  },
  'sessions-endorsed-skills': {
    title: 'មើល skills ដែលត្រូវបានណែនាំ',
    summary:
      '/skills រាយជម្រើសដែលបានណែនាំ ដូចជា optimization, todo-planning-skill និង firefox-browser។ ផ្សេងៗទៀតដំឡើងដោយ npx skills add។',
  },
  'sessions-mcp-server-fields': {
    title: 'កែសម្រួល MCP server ក្នុង JSON',
    summary:
      'JSON របស់ server អនុញ្ញាតឱ្យអ្នកចែករំលែក instance តែមួយ បិទនិយមន័យដោយមិនលុបវា ឬបង្កើន timeout លំនាំដើម 30 វិនាទីសម្រាប់ការឆ្លើយតប។',
  },
  'sessions-mcp-transports': {
    title: 'ជ្រើសរើស transport របស់ MCP server',
    summary:
      'ប្រកាសពាក្យបញ្ជា stdio, URL Streamable HTTP ឬ SSE បុរាណ។ server ពីចម្ងាយប្រើ header ថេរ ឬ rayu mcp login។',
  },
  'sessions-mcp-cli': {
    title: 'រាយ សាកល្បង និងផ្ទៀងផ្ទាត់ MCP server',
    summary:
      'rayu mcp list អានការកំណត់ដោយមិនតភ្ជាប់ test តភ្ជាប់ម្តង login រក្សាទុក OAuth ហើយ logout បំភ្លេចវាក្នុងម៉ាស៊ីន។',
  },
  'sessions-mcp-tool-exposure': {
    title: 'គ្រប់គ្រងរបៀបដែលឧបករណ៍ MCP ត្រូវបានបង្ហាញ',
    summary:
      'mcp_tools = "auto" រក្សាបញ្ជីឧបករណ៍ដែលបាន cache ដោយស្ថេរភាព ចំណែក eager បង្ហាញឧបករណ៍ MCP ទាំងអស់នៅសំណើដំបូង។',
  },
  'sessions-mcp-tool-names': {
    title: 'របៀបដែលឧបករណ៍ MCP លេចឡើងក្នុងវគ្គ',
    summary:
      'ឧបករណ៍របស់ server បង្ហាញជា mcp__<server>__<tool> ហើយ schema ត្រូវចាប់យកនៅពេលចាប់ផ្តើមវគ្គ ដូច្នេះសូមចាប់ផ្តើមឡើងវិញក្រោយបន្ថែមវា។',
  },
  'sessions-mcp-security': {
    title: 'រក្សា MCP server ឱ្យស្ថិតក្នុងព្រំដែន',
    summary:
      'server នីមួយៗទទួលតែ environment និង header ដែលអ្នកកំណត់ប៉ុណ្ណោះ។ ចាត់ទុក server របស់ភាគីទីបីថាជាកូដដែលអ្នកជ្រើសរើសដំណើរការ។',
  },
  'sessions-mcp-headless': {
    title: 'ប្រើ MCP ក្នុងការដំណើរការ headless',
    summary:
      'rayu run ផ្ទុកការកំណត់ MCP ដូច TUI។ schema ដែលបាន cache បង្ហាញពីដើម ហើយការតភ្ជាប់បើកនៅពេលហៅឧបករណ៍លើកដំបូង។',
  },
  'sessions-mcp-publishes': {
    title: 'អ្វីដែល MCP server អាចបង្ហាញ',
    summary:
      'ក្រៅពីឧបករណ៍ server អាចផ្សព្វផ្សាយ resource ដែលម៉ូដែលអាន prompt ដែលក្លាយជាពាក្យបញ្ជា និង skill ដែលមានឈ្មោះ <server>:<skill>។',
  },
  'sessions-subagent-commands': {
    title: 'ដំណើរការ subagent និងការពិនិត្យជាវគ្គ',
    summary:
      'ប្រើ /subagent សម្រាប់អ្នកធ្វើការងារផ្តោតលើកិច្ចការជាក់លាក់ /review សម្រាប់ពិនិត្យកូដ /judge សម្រាប់ភស្តុតាងការសាកល្បង ឬបើក/បិទការពិនិត្យ និងការវិនិច្ឆ័យចុងវេន។',
  },
  'sessions-swarm-limits': {
    title: 'ចំនួន worker swarm ដែលអាចដំណើរការបាន',
    summary:
      'លំនាំដើមរបស់ swarm អនុញ្ញាត 1,000 សមាជិក និងភ្នាក់ងារដំណើរការព្រមគ្នា 32 (0 មានន័យថាគ្មានដែនកំណត់) ជាមួយការបំបែកការងារត្រឹមមួយកម្រិត។',
  },
  'sessions-swarm-control': {
    title: 'គ្រប់គ្រង worker របស់ swarm',
    summary:
      'ឧបករណ៍ swarm បង្កើត worker តាម lane ពិនិត្យស្ថានភាព និងសេចក្តីសង្ខេប ផ្ញើសារ ឬរង់ចាំពួកវា ហើយបញ្ឈប់ បន្ត ឬសាកល្បងម្តងទៀត។',
  },
  'sessions-swarm-monitor': {
    title: 'តាមដាន worker swarm ផ្ទាល់',
    summary:
      'តាមដានការងាររបស់ Orchestrator ដោយ /activity, /bg, tab Swarm ក្នុង Desktop ឬ VS Code ឬ rayu replay <id> --swarm។',
  },
  'sessions-swarm-spawn-modes': {
    title: 'ជ្រើសរើសរបៀបចាប់ផ្តើម worker swarm',
    summary:
      'តាមលំនាំដើម worker ចាប់ផ្តើមជា inline ឬជា visible, headless ឬ auto។ ការផ្លាស់ប្តូរដែលមានហានិភ័យអាចដំណើរការក្នុង worktree ដាច់ដោយឡែក។',
  },
  'sessions-hook-feedback': {
    title: 'ផ្ញើមតិកែលម្អ lint ទៅម៉ូដែល',
    summary:
      'post_tool_feedback ដំណើរការក្រោយការហៅឧបករណ៍ដែលជោគជ័យនីមួយៗ ហើយបន្ថែម stdout របស់វា ដល់ទៅ 8 KB ក្រោម [post_tool_feedback]។',
  },
  'sessions-hook-transform': {
    title: 'សរសេរ input របស់ឧបករណ៍ឡើងវិញមុនពេលដំណើរការ',
    summary:
      'pre_tool_transform ជំនួស input JSON របស់ឧបករណ៍មុនការផ្ទៀងផ្ទាត់ និងមុនការត្រួតពិនិត្យ pre_tool ដូច្នេះគោលនយោបាយឃើញ input ចុងក្រោយ។',
  },
  'sessions-hook-context': {
    title: 'បញ្ចូលបរិបទឃ្លាំងកូដថ្មីៗ',
    summary:
      "session_start_context និង turn_start_context បន្ថែម stdout របស់ hook នៅពេលចាប់ផ្តើមវគ្គ ឬមុនវេននីមួយៗរបស់អ្នកប្រើ។",
  },
  'sessions-hook-contract': {
    title: 'របៀបដែល RayuCode ដំណើរការ hook',
    summary:
      'Rayu ញែកពាក្យបញ្ជា hook តាមរបៀប shell ប៉ុន្តែដំណើរការវាផ្ទាល់ក្នុងថតវគ្គ។ stdout និង stderr មានសារៈសំខាន់តែនៅកន្លែងដែលបានកំណត់ប៉ុណ្ណោះ។',
  },
  'sessions-hook-env-contract': {
    title: 'អ្វីដែល hook ទទួលបាន',
    summary:
      'hook នីមួយៗទទួលបាន event, session ID, ថតការងារ និង payload JSON ទំហំ 16 KB។ ការហៅ rayu ជាប់ជាន់គ្នាដំណើរការដោយបិទ hooks។',
  },
  'sessions-hook-overrides': {
    title: 'ជាន់លើ hooks សម្រាប់ការដំណើរការតែមួយ',
    summary:
      'ពាក្យបញ្ជា hook នីមួយៗមាន environment override ដែលឈ្នះ config.toml។ កំណត់ override ទទេ ដើម្បីបិទវាសម្រាប់ការដំណើរការតែមួយ។',
  },
  'sessions-hook-debug': {
    title: 'រកកំហុស hook ស្ងាត់ឈឹង',
    summary:
      'hook ដែលមិនដែលទប់ស្កាត់ ជាធម្មតាបរាជ័យដោយបើកចំហ (fail open)។ លេង payload ឡើងវិញដោយដៃ រួចពិនិត្យ shebang សិទ្ធិ និង timeout របស់វា។',
  },
  'sessions-hook-multi-scripts': {
    title: 'ដំណើរការ script hook ច្រើនក្នុងមួយ event',
    summary:
      'hook នីមួយៗទទួល string ឬ array។ observer ដំណើរការដោយឯករាជ្យ ចំណែក gate, transformer និង feedback ដំណើរការតាមលំដាប់។',
  },
  'sessions-hook-post-tool': {
    title: 'អានវាលនានារបស់ hook post_tool',
    summary:
      'post_tool ទទួលឈ្មោះឧបករណ៍ input ស្ថានភាព និងទំហំ output។ ផ្លូវដែលត្រូវប៉ះពាល់មកពី input មិនមែនពីផលប៉ះពាល់របស់ shell ទេ។',
  },
  'sessions-turn-end-payload': {
    title: 'អានវាលនានារបស់ hook turn_end',
    summary:
      'turn_end ទទួលបានស្ថានភាព រយៈពេល ម៉ូដែល តួអក្សរដំបូង 4,000 នៃការឆ្លើយតបចុងក្រោយ និងចំនួន token របស់ provider។',
  },
  'integrations-headless-log-prompt': {
    title: 'ពន្យល់ log ក្នុងការដំណើរការ headless',
    summary:
      'rayu run គ្មានទម្រង់បញ្ចូល prompt តាម stdin ទេ ដូច្នេះសូមបញ្ចូល log ទៅក្នុង argument សារដោយ $(cat error.log)។',
  },
  'integrations-headless-json-fields': {
    title: 'អានវាលនានាពី rayu run --json',
    summary:
      'លទ្ធផល JSON រួមមាន .provider, .model, .usage, .rayu_credits ដែលអាចមាន និង .session_id សម្រាប់បន្តនៅពេលក្រោយ។',
  },
  'integrations-headless-session-resume': {
    title: 'បន្តវគ្គក្នុង script',
    summary:
      'រក្សាទុក .session_id ពីការដំណើរការ JSON លើកដំបូង រួចផ្ញើវាទៅ --resume ក្នុងការហៅបន្ទាប់ ដើម្បីរក្សាបរិបទដដែល។',
  },
  'integrations-headless-ndjson-stream': {
    title: 'ផ្ញើវឌ្ឍនភាពជាបន្តជាមួយ --ndjson',
    summary:
      'ប្រើ --ndjson ដើម្បីផ្ញើ event ជាបន្ត ត្រងវាដោយ jq ហើយអានចម្លើយចុងក្រោយពី event done ចុងក្រោយ។',
  },
  'integrations-precommit-review-hook': {
    title: 'ពិនិត្យ diff ដែលបានដាក់ stage មុនធ្វើ commit',
    summary:
      'ក្នុង hook pre-commit សូមផ្ញើ diff របស់ Rust ដែលបានដាក់ stage ទៅ rayu run --json ហើយប្រើ jq ដើម្បីបដិសេធអ្វីដែលមិនចាប់ផ្តើមដោយ PASS។',
  },
  'integrations-headless-mcp-tuning': {
    title: 'បង្កើនល្បឿន MCP ក្នុងការដំណើរការ headless',
    summary:
      'រំលង MCP ដោយ RAYU_RUN_MCP=0 ឬកែ RAYU_RUN_MCP_WAIT_MS។ schema ដែលបាន cache ផ្ទុកភ្លាមៗ។',
  },
  'integrations-headless-cost-levers': {
    title: 'កាត់បន្ថយថ្លៃនៃការដំណើរការ headless',
    summary:
      'កំណត់ចំនួនវេនដោយ RAYU_RUN_AUTO_POKE=0 ប្រើម៉ូដែលតូចជាង ឬ tool profile តូចជាង រំលង MCP ហើយរុំការដំណើរការដោយពាក្យបញ្ជា timeout។',
  },
  'integrations-headless-verdicts': {
    title: 'ពិនិត្យសេចក្តីសម្រេចនៃការងារក្នុង script',
    summary:
      'លេខកូដចេញប្រាប់តែ 0 ឬ 1 ប៉ុណ្ណោះ ដូច្នេះសូមសុំសេចក្តីសម្រេចជា JSON ក្នុង .text ឬចាប់យក RAYU_HOOK_STATUS ពី hook turn_end។',
  },
  'integrations-acp-editor-profile': {
    title: 'ភ្ជាប់ editor ដែលគាំទ្រ ACP',
    summary:
      'ដំណើរការ rayu acp សម្រាប់ Zed, JetBrains ឬ Neovim ដោយជ្រើស --profile standard, extended ឬ full ដើម្បីកំណត់សមត្ថភាពរបស់វា។',
  },
  'integrations-terminal-emulator-picker': {
    title: 'ជ្រើសរើស terminal សម្រាប់ RayuCode',
    summary:
      'Rayu ដំណើរការក្នុង terminal ANSI ណាមួយ។ iTerm2, Kitty, WezTerm, Ghostty និង Windows Terminal បន្ថែមការគាំទ្រក្តារចុចបានល្អជាង និងពណ៌ច្បាស់ជាង។',
  },
  'integrations-terminal-reattach-daemon': {
    title: 'ភ្ជាប់ឡើងវិញក្រោយបិទ terminal',
    summary:
      'ការបិទ terminal មិនបញ្ឈប់ daemon ទេ។ subagent និងការដំណើរការរបស់ Orchestrator នៅតែបន្ត ហើយ rayu --resume ភ្ជាប់ឡើងវិញ។',
  },
  'integrations-clipboard-image-pasting': {
    title: 'បើកការបិទភ្ជាប់រូបភាពពី clipboard',
    summary:
      'ចម្លងរូបភាព រួចបិទភ្ជាប់វាទៅ TUI លើ macOS ឬ Windows។ លើ Linux សូមដំឡើង wl-clipboard សម្រាប់ Wayland ឬ xclip សម្រាប់ X11។',
  },
  'integrations-media-model-catalog': {
    title: 'ស្វែងរក model id របស់មេឌៀ',
    summary:
      'សាកសួរ /v1/models?modality=image ឬ ?modality=video រួចពិនិត្យតម្លៃ កម្រិត resolution ដែនកំណត់ និង id ពេញលេញរបស់ធាតុនីមួយៗ។',
  },
  'integrations-image-edit-reference': {
    title: 'កែរូបភាពដោយប្រើរូបភាពយោង',
    summary:
      'លើម៉ូដែលរូបភាពដែលអាចកែបាន សូមផ្ញើ URL https ឬ data URL base64 ជាមួយ prompt របស់អ្នក រួចអាន revised_prompt។',
  },
  'integrations-video-generation-endpoint': {
    title: 'បង្កើតវីដេអូតាម API',
    summary:
      'ជ្រើសរើស model id សម្រាប់ resolution ដែលអ្នកចង់បាន POST prompt រយៈពេល និងសមាមាត្រ ហើយកំណត់ timeout របស់ client ជាច្រើននាទី។',
  },
  'integrations-media-error-triage': {
    title: 'ដោះស្រាយកំហុសមេឌៀ API ទូទៅ',
    summary:
      '400 មានន័យថាសំណើមិនត្រឹមត្រូវ 403 មានន័យថាកញ្ចប់ ឬ allowlist បានទប់ស្កាត់ 404 ម៉ូដែលមិនស្គាល់ ហើយ 429 គឺដែនកំណត់។',
  },
  'integrations-media-billing-timeouts': {
    title: 'ជៀសវាងការភ្ញាក់ផ្អើលពីវិក្កយបត្រមេឌៀ',
    summary:
      'ការបង្កើតដែលបរាជ័យមិនត្រូវគិតថ្លៃទេ ប៉ុន្តែ timeout ក្រោយពេល server បញ្ចប់រួចអាចនៅតែត្រូវគិតថ្លៃ។ ដូច្នេះសូមប្រើ timeout ឱ្យបានវែងល្មមមុនសាកល្បងម្តងទៀត។',
  },
  'integrations-image-openai-sdk': {
    title: 'បង្កើតរូបភាពដោយ OpenAI SDK',
    summary:
      'ចង្អុល OpenAI SDK សម្រាប់ Python ឬ JavaScript ទៅ gateway ហៅ images.generate រួចអាន image.data[0].url។',
  },
  'integrations-audio-operation-catalog': {
    title: 'ជ្រើសរើសប្រតិបត្តិការសំឡេង',
    summary:
      'ត្រង GET /v1/models?modality=audio តាមប្រតិបត្តិការ ដើម្បីប្រៀបធៀបតម្លៃក្នុងមួយវិនាទី codec និងសំឡេងរបស់ម៉ូដែលនីមួយៗ។',
  },
  'integrations-audio-billing-model': {
    title: 'យល់ដឹងពីការគិតថ្លៃសំឡេង',
    summary:
      'តម្លៃសំឡេងគិតតាមវិនាទី។ ការហៅជា batch ទូទាត់តាមរយៈពេលដែលបានវាស់ ហើយវគ្គ realtime គិតថ្លៃតាមចំនួន byte PCM16 ដែលបានផ្ញើ។',
  },
  'integrations-audio-stt-sse-stream': {
    title: 'ផ្ញើអត្ថបទបំប្លែងជាបន្តពី batch STT',
    summary:
      'បន្ថែម stream=true ជា multipart ទៅការហៅ batch STT ដែលគាំទ្រ streaming។ បើត្រូវបានបដិសេធ សូមប្តូរទៅម៉ូដែល stt_realtime។',
  },
  'integrations-audio-tts-batch': {
    title: 'បង្កើតសំឡេងនិយាយជា MP3',
    summary:
      'POST model, អត្ថបទ input, សំឡេង និង response_format ទៅ /v1/audio/speech រួចរក្សាទុកតួសំឡេងដើមជាឯកសារ MP3។',
  },
  'integrations-audio-openai-sdk': {
    title: 'បំប្លែងសំឡេងទៅអក្សរ និងបង្កើតសំឡេងដោយ OpenAI SDK',
    summary:
      'ប្តូរតែ base_url និង api_key ប៉ុណ្ណោះ ដើម្បីប្រើ OpenAI SDK សម្រាប់ការបំប្លែងសំឡេងទៅអក្សរ និងការបង្កើតសំឡេងជា batch របស់ Rayu។',
  },
  'integrations-audio-realtime-stt': {
    title: 'ផ្ញើអក្សររត់ៗពីសំឡេងនិយាយផ្ទាល់',
    summary:
      'បង្កើត ticket stt_realtime ផ្ញើដុំ PCM16 ជា base64 បន្តបន្ទាប់ពី session.ready រួចផ្ញើ input.commit ដើម្បីបញ្ចប់។',
  },
  'integrations-audio-live-translation': {
    title: 'ផ្សាយការបកប្រែផ្ទាល់ជាបន្ត',
    summary:
      'បង្កើត ticket live_translation សម្រាប់គូភាសា ផ្ញើសំឡេង PCM16 ជាបន្ត ហើយប្តូរភាសាកណ្តាលវគ្គដោយ session.configure។',
  },
  'integrations-audio-realtime-close-codes': {
    title: 'ដោះស្រាយកូដបិទរបស់ realtime',
    summary:
      'ពេលការតភ្ជាប់បិទ សូមឈប់សាកល្បងម្តងទៀតបន្ទាប់ពី 4001។ យក ticket ថ្មីសម្រាប់ 4002 ឬ 4003 ហើយសាកល្បង 4004 ម្តងទៀតដោយបង្កើនចន្លោះពេលបន្តិចម្តងៗ។',
  },
  'integrations-audio-error-fixes': {
    title: 'ដោះស្រាយកំហុសសំឡេងទូទៅ',
    summary:
      'អាន rayu_code ដើម្បីកែប្រតិបត្តិការខុស សំឡេងមិនស្គាល់ អត្រាគំរូមិនត្រឹមត្រូវ codec មិនគាំទ្រ ឬការផ្ទុកឡើងធំពេក។',
  },
}
