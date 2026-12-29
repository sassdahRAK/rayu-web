import type { ReactNode } from "react";
import type { MemoryPlate } from "./MemoryGallery";
import s from "./about.module.css";

/**
 * The five original plates in the About memory gallery. They are drawings made
 * for this page from the Relay visual grammar (paper, graphite, one violet
 * trace) and carry only facts already stated on this site: the relay concept,
 * the Rayu Custom and Rayu Khmer typefaces, Khmer in the terminal, Cambodia
 * and the founder, and the five commitments. No event photographs are used.
 */

function PlateFrame({ children }: { children: ReactNode }) {
  return (
    <svg className={s.plateSvg} viewBox="0 0 320 400" aria-hidden="true" focusable="false">
      <rect x="0.5" y="0.5" width="319" height="399" className={s.pPaper} />
      {children}
    </svg>
  );
}

function PrintGrid() {
  return (
    <g className={s.pGrid} aria-hidden="true">
      {[56, 96, 136, 176, 216, 256, 296, 336, 376].map((y) => (
        <line key={`h${y}`} x1="0" y1={y} x2="320" y2={y} />
      ))}
      {[40, 80, 120, 160, 200, 240, 280].map((x) => (
        <line key={`v${x}`} x1={x} y1="0" x2={x} y2="400" />
      ))}
    </g>
  );
}

const relayPlate = (
  <PlateFrame>
    <PrintGrid />
    <text x="24" y="34" className={s.pMono} fontSize="9">
      Relay Plate 001
    </text>

    {/* Request enters, reaches the orchestrator junction. */}
    <path className={s.pTrace} d="M24 72 H112" />
    <rect className={s.pNode} x="118" y="62" width="20" height="20" transform="rotate(45 128 72)" />
    <circle className={s.pDot} cx="128" cy="72" r="3" />

    {/* Three scoped tasks leave the junction. */}
    <path className={s.pTrace} d="M140 72 C 186 72, 190 108, 232 108 H 286" />
    <path className={s.pTrace} d="M140 72 C 186 72, 190 148, 232 148 H 286" />
    <path className={s.pTrace} d="M140 72 C 186 72, 190 188, 232 188 H 286" />
    <circle className={s.pDot} cx="286" cy="108" r="3" />
    <circle className={s.pDot} cx="286" cy="148" r="3" />
    <circle className={s.pDot} cx="286" cy="188" r="3" />

    {/* Results return as one reviewed diff. */}
    <path className={s.pTrace} d="M286 108 C 270 222, 232 232, 204 240" />
    <path className={s.pTrace} d="M286 148 C 272 212, 240 228, 204 240" />
    <path className={s.pTrace} d="M286 188 C 268 212, 238 228, 204 240" />
    <circle className={s.pDot} cx="204" cy="240" r="3.5" />
    <path className={s.pTrace} d="M204 240 V 256" />

    <rect className={s.pDiffBox} x="88" y="256" width="204" height="54" rx="6" />
    <text x="100" y="278" className={s.pDel} fontSize="11">
      - return now &gt; exp
    </text>
    <text x="100" y="296" className={s.pAdd} fontSize="11">
      + return now &gt; exp + 60_000
    </text>

    {/* Verification seal. */}
    <circle className={s.pSeal} cx="262" cy="348" r="17" />
    <path className={s.pTrace} d="M254 348 l6 6 l10 -12" />

    <text x="24" y="344" className={s.pWordColor} fontSize="25">
      Rayu Code
    </text>
    <text x="24" y="372" lang="km" className={s.pKhmer} fontSize="15">
      {"\u179A\u17C9\u17B6\u1799\u17BC \u1780\u17BC\u178A"}
    </text>
    <text x="24" y="390" className={s.pMono} fontSize="7.5">
      request → orchestrator → tasks → diff → verify
    </text>
  </PlateFrame>
);

const typePlate = (
  <PlateFrame>
    <line x1="24" y1="86" x2="296" y2="86" className={s.pHair} />
    <line x1="24" y1="232" x2="296" y2="232" className={s.pHair} />
    <line x1="24" y1="320" x2="296" y2="320" className={s.pHair} />
    <text x="24" y="48" className={s.pMono} fontSize="9">
      Rayu Custom · Regular
    </text>
    <text x="22" y="184" className={s.pWord} fontSize="116">
      Rayu
    </text>
    <text x="22" y="312" className={s.pWord} fontSize="108">
      Code
    </text>
    <path className={s.pTrace} d="M24 350 H 168" />
    <circle className={s.pDot} cx="168" cy="350" r="3" />
    <text x="24" y="374" className={s.pMono} fontSize="9">
      wordmark and section heads
    </text>
  </PlateFrame>
);

const khmerPlate = (
  <PlateFrame>
    <text x="24" y="48" className={s.pMono} fontSize="9">
      Khmer in the terminal
    </text>
    <rect x="20" y="72" width="280" height="222" rx="12" className={s.pDemoBox} />
    <circle cx="40" cy="94" r="3" className={s.pTermDot} />
    <circle cx="52" cy="94" r="3" className={s.pTermDot} />
    <circle cx="64" cy="94" r="3" className={s.pTermDot} />
    <text x="40" y="136" className={s.pTermAccent} fontSize="12">
      % rayu
    </text>
    <text x="40" y="202" lang="km" className={s.pTermKhmer} fontSize="34">
      {"\u179A\u17C9\u17B6\u1799\u17BC \u1780\u17BC\u178A"}
    </text>
    <text x="40" y="246" className={s.pTermText} fontSize="12">
      /config-font
    </text>
    <text x="40" y="272" className={s.pTermMuted} fontSize="10.5">
      own Khmer font · joins its letters
    </text>
    <path className={s.pTrace} d="M24 342 H 200" />
    <circle className={s.pDot} cx="200" cy="342" r="3" />
    <text x="24" y="370" className={s.pMono} fontSize="9">
      menus stay in English
    </text>
  </PlateFrame>
);

const cambodiaPlate = (
  <PlateFrame>
    <PrintGrid />
    <text x="24" y="64" className={s.pSans} fontSize="13">
      Made in
    </text>
    <text x="22" y="164" className={s.pWord} fontSize="59">
      Cambodia
    </text>
    <path className={s.pTrace} d="M24 190 H 244" />
    <circle className={s.pDot} cx="244" cy="190" r="3.5" />
    <text x="24" y="228" className={s.pSans} fontSize="13">
      Founded by Choeng Rayu
    </text>
    <text x="24" y="252" className={s.pSans} fontSize="13">
      Built for developers, students and businesses
    </text>
    <text x="24" y="366" className={s.pMono} fontSize="9">
      rayucode.com
    </text>
  </PlateFrame>
);

const reachPlate = (
  <PlateFrame>
    <circle cx="160" cy="196" r="96" className={s.pOrbit} />
    <path className={s.pTrace} d="M160 100 A 96 96 0 1 1 103.6 273.7" />

    <circle className={s.pHairNode} cx="160" cy="100" r="4" />
    <circle className={s.pHairNode} cx="251.3" cy="166.3" r="4" />
    <circle className={s.pHairNode} cx="216.4" cy="273.7" r="4" />
    <circle className={s.pHairNode} cx="103.6" cy="273.7" r="4" />
    <circle className={s.pHairNode} cx="68.7" cy="166.3" r="4" />

    <circle className={s.pSeal} cx="160" cy="196" r="19" />
    <circle className={s.pDot} cx="160" cy="196" r="6" />
    <text x="160" y="236" textAnchor="middle" className={s.pSansStrong} fontSize="12">
      Everyone
    </text>

    <text x="160" y="82" textAnchor="middle" className={s.pLabel} fontSize="10.5">
      Accessibility
    </text>
    <text x="270" y="147" textAnchor="middle" className={s.pLabel} fontSize="10.5">
      Affordability
    </text>
    <text x="236" y="300" textAnchor="middle" className={s.pLabel} fontSize="10.5">
      Innovation
    </text>
    <text x="84" y="300" textAnchor="middle" className={s.pLabel} fontSize="10.5">
      Empowerment
    </text>
    <text x="55" y="147" textAnchor="middle" className={s.pLabel} fontSize="10.5">
      Community First
    </text>
  </PlateFrame>
);

const PLATES_EN: MemoryPlate[] = [
  {
    id: "relay",
    number: "001",
    title: "The relay",
    short: "One request, one reviewed diff",
    caption: "One request enters, the orchestrator scopes it, and the work returns as a reviewed diff.",
    body: "Rayu Code splits work only when it divides cleanly. Small, focused edits stay in one session; when tasks sit in different files or checks, subagents take them and return the changes for you to approve.",
    alt: "Relay Plate 001: a violet trace carries a request to an orchestrator junction, branches into three scoped tasks, returns to a two-line diff and ends at a verification seal, with Rayu Code set in Rayu Custom Color and រាយុកូដ in Rayu Khmer.",
    art: relayPlate,
  },
  {
    id: "letterforms",
    number: "002",
    title: "The letterforms",
    short: "Rayu Custom Color, one weight",
    caption: "Rayu Custom Color sets the wordmark and the headings.",
    body: "Rayu Code is drawn in its own letterforms: squared cuts on a single weight. The type carries the brand on reading surfaces while the interface stays quiet.",
    alt: "A typographic plate showing the words Rayu Code in the Rayu Custom Color letterface over three hairline baselines.",
    art: typePlate,
  },
  {
    id: "khmer",
    number: "003",
    title: "Khmer in the terminal",
    short: "Its own font, joined letters",
    caption: "Khmer joins its letters in the terminal.",
    body: "RayuCode brings its own Khmer font and joins the letters itself. /config-font changes them, and the menus are in English.",
    alt: "A graphite terminal plate showing the command rayu, the Khmer brand line រាយុកូដ and the slash command /config-font.",
    art: khmerPlate,
    link: { href: "/faq#khmer", label: "Read the Khmer answer" },
  },
  {
    id: "cambodia",
    number: "004",
    title: "Made in Cambodia",
    short: "Where Rayu Code is built",
    caption: "Made in Cambodia. Founded by Choeng Rayu.",
    body: "RayuCode is built in Cambodia with a purpose beyond profit: practical AI for developers, students, and businesses without financial barriers.",
    alt: "A paper plate reading Made in Cambodia in Rayu Custom Color, with a violet trace and the line Founded by Choeng Rayu.",
    art: cambodiaPlate,
  },
  {
    id: "reach",
    number: "005",
    title: "Everyone's reach",
    short: "Five commitments, one centre",
    caption: "Bringing AI within everyone's reach.",
    body: "Five commitments hold the promise together: Accessibility, Affordability, Innovation, Empowerment and Community First.",
    alt: "An orbit plate with five hairline nodes for the five values and a violet node at the centre labelled Everyone, joined by one violet trace.",
    art: reachPlate,
  },
];

const PLATES_KM: MemoryPlate[] = [
  {
    id: "relay",
    number: "001",
    title: "Relay",
    short: "សំណើមួយ diff មួយដែលបានពិនិត្យ",
    caption: "សំណើមួយចូល Orchestrator បែងចែកវា ហើយការងារត្រឡប់មកវិញជា diff ដែលបានពិនិត្យ។",
    body: "រាយុកូដ បែងចែកការងារតែនៅពេលវាបែងចែកបានស្អាត។ ការកែតូចតាច ផ្តោតលើចំណុចតែមួយ នៅក្នុង session តែមួយ។ នៅពេលការងារស្ថិតក្នុងឯកសារ ឬការត្រួតពិនិត្យផ្សេងៗគ្នា subagent ទទួលវា ហើយបញ្ជូនការផ្លាស់ប្តូរមកវិញដើម្បីឲ្យអ្នកអនុម័ត។",
    alt: "ផ្លាក Relay 001៖ ខ្សែពណ៌ស្វាយនាំសំណើមួយទៅកណ្តាល Orchestrator បំបែកជាការងារបី ត្រឡប់មកជា diff ពីរបន្ទាត់ ហើយបញ្ចប់នៅត្រាផ្ទៀងផ្ទាត់ ជាមួយពាក្យ Rayu Code ក្នុង Rayu Custom Color និង រាយុកូដ ក្នុង Rayu Khmer។",
    art: relayPlate,
  },
  {
    id: "letterforms",
    number: "002",
    title: "រូបអក្សរ",
    short: "Rayu Custom Color ទម្ងន់តែមួយ",
    caption: "Rayu Custom Color កំណត់ wordmark និងចំណងជើង។",
    body: "Rayu Code ត្រូវបានគូរជារូបអក្សរផ្ទាល់ខ្លួន៖ កាត់ជ្រុងជាការ៉េ ទម្ងន់តែមួយ។ ពុម្ពអក្សរនេះយកយីហោនៅលើផ្ទៃអាន ខណៈចំណុចប្រទាក់នៅស្ងប់ស្ងាត់។",
    alt: "ផ្លាកអក្សរសាស្ត្របង្ហាញពាក្យ Rayu Code ក្នុងពុម្ព Rayu Custom Color លើបន្ទាត់ស្តើងបី។",
    art: typePlate,
  },
  {
    id: "khmer",
    number: "003",
    title: "ភាសាខ្មែរក្នុង terminal",
    short: "ពុម្ពអក្សរផ្ទាល់ខ្លួន អក្សរភ្ជាប់គ្នា",
    caption: "ភាសាខ្មែរភ្ជាប់អក្សរក្នុង terminal។",
    body: "RayuCode នាំយកពុម្ពអក្សរខ្មែរផ្ទាល់ខ្លួន ហើយភ្ជាប់អក្សរដោយខ្លួនឯង។ /config-font ប្តូរពុម្ពអក្សរ ហើយម៉ឺនុយនៅជាភាសាអង់គ្លេស។",
    alt: "ផ្លាក terminal ពណ៌ក្រាហ្វិតបង្ហាញពាក្យបញ្ជា rayu បន្ទាត់យីហោខ្មែរ រាយុកូដ និងពាក្យបញ្ជា slash /config-font។",
    art: khmerPlate,
    link: { href: "/faq#khmer", label: "អានចម្លើយអំពីភាសាខ្មែរ" },
  },
  {
    id: "cambodia",
    number: "004",
    title: "ផលិតនៅកម្ពុជា",
    short: "កន្លែងដែល រាយុកូដ ត្រូវបានបង្កើត",
    caption: "ផលិតនៅកម្ពុជា។ បង្កើតដោយ Choeng Rayu។",
    body: "RayuCode ត្រូវបានបង្កើតនៅកម្ពុជាដោយមានគោលបំណងលើសពីប្រាក់ចំណេញ៖ AI ជាក់ស្តែងសម្រាប់អ្នកអភិវឌ្ឍន៍ និស្សិត និងអាជីវកម្ម ដោយគ្មានឧបសគ្គហិរញ្ញវត្ថុ។",
    alt: "ផ្លាកក្រដាសសរសេរថា Made in Cambodia ក្នុង Rayu Custom Color ជាមួយខ្សែពណ៌ស្វាយ និងបន្ទាត់ Founded by Choeng Rayu។",
    art: cambodiaPlate,
  },
  {
    id: "reach",
    number: "005",
    title: "ការទៅដល់អ្នកទាំងអស់គ្នា",
    short: "ការប្តេជ្ញាប្រាំ កណ្តាលតែមួយ",
    caption: "នាំ AI ឲ្យអ្នកទាំងអស់គ្នាអាចចូលដល់បាន។",
    body: "ការប្តេជ្ញាប្រាំរួមគ្នាជាសន្យាតែមួយ៖ ភាពអាចប្រើបាន តម្លៃសមរម្យ ការច្នៃប្រឌិត ការបង្កើនសមត្ថភាព និងសហគមន៍មុនគេ។",
    alt: "ផ្លាកគន្លងមានថ្នាំងស្តើងប្រាំសម្រាប់គុណតម្លៃទាំងប្រាំ និងថ្នាំងពណ៌ស្វាយនៅកណ្តាលដាក់ស្លាកថា Everyone ភ្ជាប់ដោយខ្សែពណ៌ស្វាយតែមួយ។",
    art: reachPlate,
  },
];

export function platesFor(lang: "en" | "km"): MemoryPlate[] {
  return lang === "km" ? PLATES_KM : PLATES_EN;
}

export const PLATES = PLATES_EN;
