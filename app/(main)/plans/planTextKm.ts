/**
 * Khmer copy for plan descriptions, benefit bullets and badges that come from
 * the plan catalog (or its local fallbacks). Admin-authored text that is not in
 * this table is shown exactly as published, so a new catalog edit never renders
 * blank or guessed Khmer.
 */
const KM: Record<string, string> = {
  // Local fallback descriptions (PLAN_DESCRIPTIONS)
  'Bring your own keys. The full agent, at no cost.':
    'នាំកូនសោផ្ទាល់ខ្លួនរបស់អ្នក។ ភ្នាក់ងារពេញលេញ ដោយមិនចំណាយ។',
  'Hosted models at the lowest price, plus every BYOK feature.':
    'ម៉ូដែលបង្ហោះក្នុងតម្លៃទាបបំផុត បូករួមមុខងារ BYOK ទាំងអស់។',
  'Hosted models with no keys to manage, and API access.':
    'ម៉ូដែលបង្ហោះដោយមិនចាំបាច់គ្រប់គ្រងកូនសោ និងការចូលប្រើ API។',
  'More monthly credits for daily, heavier use.':
    'ឥណទានប្រចាំខែច្រើនជាង សម្រាប់ការប្រើប្រាស់ប្រចាំថ្ងៃកាន់តែច្រើន។',
  'The largest allowance, for running agents all day.':
    'ឥណទានច្រើនបំផុត សម្រាប់ដំណើរការភ្នាក់ងារពេញមួយថ្ងៃ។',
  'One shared credit pool for the whole team, with every Max feature.':
    'ឥណទានចែករំលែកមួយសម្រាប់ក្រុមទាំងមូល ជាមួយមុខងារ Max ទាំងអស់។',
  'More shared credits for larger teams.':
    'ឥណទានចែករំលែកច្រើនជាង សម្រាប់ក្រុមធំជាង។',
  'The largest team allowance, for company-wide use.':
    'ឥណទានក្រុមច្រើនបំផុត សម្រាប់ការប្រើប្រាស់ទូទាំងក្រុមហ៊ុន។',
  'Negotiated credits and limits for teams.':
    'ឥណទាន និងដែនកំណត់ដែលបានចរចាសម្រាប់ក្រុម។',

  // Add-on and pay-as-you-go defaults
  'Buy on its own (no paid base plan needed) or stack with any base plan.':
    'ទិញដាច់ដោយឡែក (មិនចាំបាច់មានកញ្ចប់មូលដ្ឋានបង់ប្រាក់) ឬបញ្ចូលជាមួយកញ្ចប់មូលដ្ឋានណាមួយ។',
  'Need only uncensored or specialized models? Buy an Add-on on its own with no paid base plan required, or combine both — each keeps its own dedicated monthly credit pool.':
    'ត្រូវការតែម៉ូដែលគ្មានការត្រួតពិនិត្យ ឬម៉ូដែលឯកទេស? ទិញកញ្ចប់បន្ថែមដាច់ដោយឡែក ដោយមិនចាំបាច់មានកញ្ចប់មូលដ្ឋានបង់ប្រាក់ ឬបញ្ចូលទាំងពីរ — នីមួយៗរក្សាឥណទានប្រចាំខែដាច់ដោយឡែករបស់ខ្លួន។',
  'Top up credits any time and pay only for what you use.':
    'បន្ថែមឥណទានបានគ្រប់ពេល ហើយបង់តែសម្រាប់អ្វីដែលអ្នកប្រើប្រាស់ប៉ុណ្ណោះ។',
  'Use base on what you need with no credit expired':
    'ប្រើតាមអ្វីដែលអ្នកត្រូវការ ដោយឥណទានមិនផុតកំណត់',

  // Live catalog descriptions
  'For individuals and side projects.': 'សម្រាប់បុគ្គល និងគម្រោងចំហៀង។',
  'Power up your CLI workflow. BYOK with full features.':
    'បង្កើនល្បឿនលំហូរការងារ CLI របស់អ្នក។ BYOK ជាមួយមុខងារពេញលេញ។',
  'Hosted models. Ideal for keyless developer sessions. Bro buy this is best for you I guarantee':
    'ម៉ូដែលបង្ហោះ។ ល្អបំផុតសម្រាប់វគ្គសរសេរកូដដោយគ្មានកូនសោ។ បង ទិញវានេះ វាល្អបំផុតសម្រាប់អ្នក ខ្ញុំធានា',
  'Best value for active developer swarms.':
    'តម្លៃល្អបំផុតសម្រាប់ក្រុមអ្នកអភិវឌ្ឍន៍សកម្ម។',
  'Designed for heavy power users requiring max throughput.':
    'រចនាឡើងសម្រាប់អ្នកប្រើប្រាស់ជំនាញធ្ងន់ធ្ងរ ដែលត្រូវការទិន្នផលអតិបរមា។',
  'One shared credit pool for a whole team. Unlimited members. Note: All Team Plan can access to all feature':
    'ឥណទានចែករំលែកមួយសម្រាប់ក្រុមទាំងមូល។ សមាជិកគ្មានដែនកំណត់។ ចំណាំ៖ កញ្ចប់ក្រុមទាំងអស់អាចចូលប្រើមុខងារទាំងអស់។',
  'A bigger shared pool for teams shipping every day. Note: All Team Plan can access to all feature':
    'ឥណទានចែករំលែកធំជាង សម្រាប់ក្រុមដែលដឹកជញ្ជូនរៀងរាល់ថ្ងៃ។ ចំណាំ៖ កញ្ចប់ក្រុមទាំងអស់អាចចូលប្រើមុខងារទាំងអស់។',
  'Maximum shared allowance for large teams. Note: All Team Plan can access to all feature':
    'ឥណទានចែករំលែកអតិបរមាសម្រាប់ក្រុមធំ។ ចំណាំ៖ កញ្ចប់ក្រុមទាំងអស់អាចចូលប្រើមុខងារទាំងអស់។',
  'For organizations at scale.': 'សម្រាប់អង្គការទ្រង់ទ្រាយធំ។',
  'Access to Our Uncensored Model: Deepseekv4.1-flash-uncensored':
    'ចូលប្រើម៉ូដែលគ្មានការត្រួតពិនិត្យរបស់យើង៖ Deepseekv4.1-flash-uncensored',

  // Badges
  'Most popular': 'ពេញនិយមបំផុត',
  'Access to our Cyber Security Model': 'ចូលប្រើម៉ូដែល Cyber Security របស់យើង',
  'For Cyber Security model': 'សម្រាប់ម៉ូដែល Cyber Security',
  'Contact sales': 'ទាក់ទងផ្នែកលក់',

  // Live catalog benefits
  'Bring Your Own API Keys (BYOK) + 10000 credits (with AI longcat model)':
    'នាំកូនសោ API ផ្ទាល់ខ្លួន (BYOK) + ឥណទាន 10000 (ជាមួយម៉ូដែល AI longcat)',
  'Unlimited daily turn usage limit':
    'ការប្រើប្រាស់វេនប្រចាំថ្ងៃគ្មានដែនកំណត់',
  'Complete CLI filesystem & shell tools':
    'ឧបករណ៍ប្រព័ន្ធឯកសារ និង shell ពេញលេញរបស់ CLI',
  'Collaborator swarms & subagent models':
    'Swarm សហការ និងម៉ូដែល subagent',
  'Native Image & Video generation tools':
    'ឧបករណ៍បង្កើតរូបភាព និងវីដេអូដើម',
  'Telegram bot remote control':
    'ការគ្រប់គ្រងពីចម្ងាយតាមបុត Telegram',
  'P2P Direct Connect': 'ការតភ្ជាប់ផ្ទាល់ P2P',
  'Absolute Privacy: No Training Data': 'ឯកជនភាពដាច់ខាត៖ គ្មានទិន្នន័យបង្វឹក',
  '40,000 credits monthly allowance': 'ឥណទាន 40,000 ក្នុងមួយខែ',
  'Rayu Hosted Proxy (No keys needed) + Free generate API key':
    'Proxy បង្ហោះដោយ Rayu (មិនត្រូវការកូនសោ) + បង្កើតកូនសោ API ដោយឥតគិតថ្លៃ',
  'Bring Your Own API Keys (BYOK)': 'នាំកូនសោ API ផ្ទាល់ខ្លួន (BYOK)',
  'Unlimited daily turns (no turn cap)':
    'វេនប្រចាំថ្ងៃគ្មានកំណត់ (គ្មានដែនកំណត់វេន)',
  'Has Many models to use': 'មានម៉ូដែលជាច្រើនអាចប្រើបាន',
  '100,000 credits monthly allowance': 'ឥណទាន 100,000 ក្នុងមួយខែ',
  'Unlimited daily turns & features':
    'វេនប្រចាំថ្ងៃ និងមុខងារគ្មានកំណត់',
  'Rayu Hosted Proxy (No keys needed) x5 + Free generate API key':
    'Proxy បង្ហោះដោយ Rayu (មិនត្រូវការកូនសោ) x5 + បង្កើតកូនសោ API ដោយឥតគិតថ្លៃ',
  '220,000 credits monthly allowance': 'ឥណទាន 220,000 ក្នុងមួយខែ',
  'Rayu Hosted Proxy (No keys needed) x15 + Free Generate API key':
    'Proxy បង្ហោះដោយ Rayu (មិនត្រូវការកូនសោ) x15 + បង្កើតកូនសោ API ដោយឥតគិតថ្លៃ',
  '540,000 credits monthly allowance': 'ឥណទាន 540,000 ក្នុងមួយខែ',
  "You'll get 1100, 000 credits per period, shared by the whole team":
    'អ្នកនឹងទទួលបានឥណទាន 1100, 000 ក្នុងមួយរយៈពេល ចែករំលែកដោយក្រុមទាំងមូល',
  'Unlimited members — the pool is the only limit':
    'សមាជិកគ្មានកំណត់ — ឥណទានរួមគ្រាន់តែជាដែនកំណត់តែមួយគត់',
  'Even split per member, override any quota':
    'បែងចែកស្មើៗគ្នាតាមសមាជិក អាចកែកូតាណាមួយបាន',
  'Rayu Hosted Proxy (No keys needed)':
    'Proxy បង្ហោះដោយ Rayu (មិនត្រូវការកូនសោ)',
  'Buy extra team credits any time':
    'ទិញឥណទានក្រុមបន្ថែមបានគ្រប់ពេល',
  "You'll get 1, 400, 000 Credits per period, shared by the whole team":
    'អ្នកនឹងទទួលបានឥណទាន 1, 400, 000 ក្នុងមួយរយៈពេល ចែករំលែកដោយក្រុមទាំងមូល',
  "You'll get 3, 100, 000 credits per period, shared by the whole team":
    'អ្នកនឹងទទួលបានឥណទាន 3, 100, 000 ក្នុងមួយរយៈពេល ចែករំលែកដោយក្រុមទាំងមូល',
  'Custom credit allowance for teams': 'ឥណទានតាមតម្រូវការសម្រាប់ក្រុម',
  'Dedicated self-hosted / custom VPC':
    'self-hosted ដាច់ដោយឡែក / VPC តាមតម្រូវការ',
  'Single Sign-On (SSO) & SAML': 'Single Sign-On (SSO) និង SAML',
  'Custom SLA & 24/7 dedicated support':
    'SLA តាមតម្រូវការ និងជំនួយពិសេស 24/7',

  // Local fallback benefit bullets (PLAN_FEATURES)
  'Your own API keys for 30+ providers':
    'កូនសោ API ផ្ទាល់ខ្លួនសម្រាប់អ្នកផ្តល់សេវា 30+ រូប',
  'Full agent: files, shell, MCP, skills':
    'ភ្នាក់ងារពេញលេញ៖ ឯកសារ, shell, MCP, skills',
  'Rayu-hosted models': 'ម៉ូដែលដែល Rayu បង្ហោះ',
  'Swarm workers and per-role models':
    'កម្មករ Swarm និងម៉ូដែលតាមតួនាទី',
  'Image and video generation': 'ការបង្កើតរូបភាព និងវីដេអូ',
  '15,000 hosted credits a month':
    'ឥណទានបង្ហោះ 15,000 ក្នុងមួយខែ',
  'No daily turn cap': 'គ្មានដែនកំណត់វេនប្រចាំថ្ងៃ',
  'API access': 'ការចូលប្រើ API',
  '50,000 hosted credits a month':
    'ឥណទានបង្ហោះ 50,000 ក្នុងមួយខែ',
  'API access for hosted models':
    'ការចូលប្រើ API សម្រាប់ម៉ូដែលបង្ហោះ',
  '115,000 hosted credits a month':
    'ឥណទានបង្ហោះ 115,000 ក្នុងមួយខែ',
  '300,000 hosted credits a month':
    'ឥណទានបង្ហោះ 300,000 ក្នុងមួយខែ',
  'Shared credit pool for every member':
    'ឥណទានចែករំលែកសម្រាប់សមាជិកគ្រប់រូប',
  'Unlimited seats': 'សមាជិកគ្មានកំណត់',
  'Every Max feature, inherited': 'មុខងារ Max ទាំងអស់ ដែលទទួលបានបន្ត',
  'A larger shared credit pool': 'ឥណទានចែករំលែកធំជាង',
  'Everything in Team, plus…': 'អ្វីៗទាំងអស់ក្នុង Team បូករួម…',
  'The largest shared credit pool': 'ឥណទានចែករំលែកធំបំផុត',
  'Everything in Team Plus, plus…': 'អ្វីៗទាំងអស់ក្នុង Team Plus បូករួម…',
  'Negotiated credit allowance': 'ឥណទានដែលបានចរចា',
  'Negotiated limits': 'ដែនកំណត់ដែលបានចរចា',
  'Every gated feature enabled': 'មុខងារមានដែនកំណត់ទាំងអស់ត្រូវបានបើក',

  // Fallback Add-on bullets from defaultAddonFeatures
  'Buy standalone (no paid base plan required) or stack with any base plan':
    'ទិញដាច់ដោយឡែក (មិនចាំបាច់មានកញ្ចប់មូលដ្ឋានបង់ប្រាក់) ឬបញ្ចូលជាមួយកញ្ចប់មូលដ្ឋានណាមួយ',
  'API access included': 'រួមមានការចូលប្រើ API',
}

const normalize = (text: string) => text.replace(/\s+/g, ' ').trim()
const NORMALIZED_KM = new Map(Object.entries(KM).map(([en, km]) => [normalize(en), km]))

export function planTextKm(text: string): string {
  const normalized = normalize(text)
  const exact = NORMALIZED_KM.get(normalized)
  if (exact) return exact
  const credits = /^([\d,]+) dedicated credits \/ 30 days$/.exec(normalized)
  if (credits) return `ឥណទានដាច់ដោយឡែក ${credits[1]} / 30 ថ្ងៃ`
  const policy = /^Includes (.+) — no manual approval \(one-time policy acceptance applies\)$/.exec(normalized)
  if (policy) {
    return `រួមមាន ${policy[1]} — គ្មានការអនុម័តដោយដៃទេ (ត្រូវយល់ព្រមលើគោលការណ៍ម្តងប៉ុណ្ណោះ)`
  }
  const noApproval = /^Includes (.+) — no manual approval request needed$/.exec(normalized)
  if (noApproval) {
    return `រួមមាន ${noApproval[1]} — មិនចាំបាច់ស្នើសុំអនុម័តដោយដៃទេ`
  }
  return text
}
