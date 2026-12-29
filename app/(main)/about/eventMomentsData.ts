export interface EventMoment {
  id: string;
  src: string;
  fullSrc: string;
  width: number;
  height: number;
  fullWidth: number;
  fullHeight: number;
  tag: string;
  dateLabel: string;
  title: string;
  caption: string;
  story: string;
  alt: string;
}

/**
 * Curated photo moments from RayuCode's booth at Franco tech (Phnom Penh,
 * 14–16 November 2026). Ten real photos selected for the About page: booth and
 * signage, live demos at the big screen, counter conversations, and group
 * photos at the booth and the official Franco tech backdrop. Copy is limited
 * to what is visible in each photo plus the event facts (Franco tech, Phnom
 * Penh, 14–16 November 2026). Dimensions match the generated WebP files in
 * /public/events/franco-tech/.
 */
export const EVENT_MOMENTS: EventMoment[] = [
  {
    id: "franco-booth-team",
    src: "/events/franco-tech/franco-booth-team.webp",
    fullSrc: "/events/franco-tech/franco-booth-team-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "Team",
    dateLabel: "15 November 2026",
    title: "At the RayuCode booth",
    caption: "Three people pose at the RayuCode booth in front of the Franco tech backdrop.",
    story:
      "Behind the group, a purple-lit arch carries the RayuCode logo above a big screen showing the RayuCode website, with the Franco tech backdrop alongside. For a team building an open-source coding agent in Cambodia, the booth was a place to show developers, students and businesses what affordable AI can look like up close.",
    alt: "Three people wearing lanyards pose at the RayuCode booth beside a Franco tech backdrop printed with the event name and 14–16 November 2026 dates, with the RayuCode logo above a big screen showing a pricing page.",
  },
  {
    id: "franco-booth-wide",
    src: "/events/franco-tech/franco-booth-wide.webp",
    fullSrc: "/events/franco-tech/franco-booth-wide-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "Booth",
    dateLabel: "16 November 2026",
    title: "The booth on the show floor",
    caption: "A wide view of the RayuCode booth on the Franco tech show floor.",
    story:
      "A wide view shows the booth on the show floor: a purple-lit arch with the RayuCode logo and big screen, a roll-up banner, and two people standing beside a white counter. Set on the golden-carpeted hall floor, the booth was built to catch the eye of people walking the Franco tech aisles.",
    alt: "Wide shot of the RayuCode booth with a purple-lit arch, a large screen, a red roll-up banner on the left, two people standing by a white counter, a “Francotech” sign on the right and golden-patterned carpet across the hall floor.",
  },
  {
    id: "franco-booth-screen",
    src: "/events/franco-tech/franco-booth-screen.webp",
    fullSrc: "/events/franco-tech/franco-booth-screen-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "Team",
    dateLabel: "16 November 2026",
    title: "In front of the product screen",
    caption: "Three people pose in front of the big screen at the RayuCode booth.",
    story:
      "The booth’s big screen is open to the RayuCode website and its pricing tiers, with the RayuCode logo mounted on the arch above and the Francotech sign alongside. Putting the product itself on the screen let visitors at Franco tech see the open-source coding agent at a glance.",
    alt: "Three people stand in front of a big screen showing the RayuCode website’s pricing page, beneath the RayuCode logo on a purple-lit booth arch and a blue “Francotech” sign at right.",
  },
  {
    id: "franco-screen-demo",
    src: "/events/franco-tech/franco-screen-demo.webp",
    fullSrc: "/events/franco-tech/franco-screen-demo-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "Live demo",
    dateLabel: "16 November 2026",
    title: "Reading the pricing on the big screen",
    caption: "Three people gather at the booth’s big screen during Franco tech.",
    story:
      "Three people stand close to the booth’s big screen, where the RayuCode website is open to its pricing tiers beneath the RayuCode logo. With the plans up on the display, visitors could see right at the booth what the open-source coding agent includes and what it costs.",
    alt: "Three people seen from behind and in profile look up at a big screen at the RayuCode booth displaying a pricing page with tier columns, beneath the RayuCode logo and beside a “Francotech” sign.",
  },
  {
    id: "franco-live-walkthrough",
    src: "/events/franco-tech/franco-live-walkthrough.webp",
    fullSrc: "/events/franco-tech/franco-live-walkthrough-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "Live demo",
    dateLabel: "16 November 2026",
    title: "A live walkthrough at the big screen",
    caption: "A presenter points to the booth’s big screen while a group of visitors watches.",
    story:
      "A team member reaches up to the booth’s big screen to walk a group of visitors through the interface, with the Franco tech backdrop behind them. Showing the RayuCode coding agent live, rather than only describing it, is how the team explains open-source, affordable AI in practice.",
    alt: "A presenter in a dark jacket, seen from behind, points at a big screen at the RayuCode booth while a group of visitors watches, with the Franco tech backdrop behind them.",
  },
  {
    id: "franco-counter-chat",
    src: "/events/franco-tech/franco-counter-chat.webp",
    fullSrc: "/events/franco-tech/franco-counter-chat-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "Community",
    dateLabel: "14 November 2026",
    title: "Opening day at the counter",
    caption: "Two people talk at the RayuCode booth counter on Franco tech’s opening day.",
    story:
      "On 14 November, the opening day of Franco tech, two people stop at the booth counter to talk beside open laptops and the booth’s screen. Conversations at the counter are where the team meets developers, students and business visitors face to face.",
    alt: "Two people talk at the RayuCode booth counter — one in a light blue shirt standing behind it, one in a dark blazer wearing a lanyard in front — with laptops on the counter and a “Francotech” sign overhead.",
  },
  {
    id: "franco-counter-laptop",
    src: "/events/franco-tech/franco-counter-laptop.webp",
    fullSrc: "/events/franco-tech/franco-counter-laptop-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "Community",
    dateLabel: "16 November 2026",
    title: "Talking it through at the counter",
    caption: "A visitor and a team member talk at the booth counter beside a laptop.",
    story:
      "A visitor with a backpack talks with a team member at the booth counter, with a keyboard and laptop in the foreground. Every stop at the counter is a chance to answer questions about RayuCode — the open-source coding agent built in Cambodia — and how affordable AI can fit a developer’s or student’s workflow.",
    alt: "A person in a white T-shirt with a backpack, seen in profile, talks with a team member in a dark blazer at the RayuCode booth counter, with a keyboard in the foreground and a big screen behind.",
  },
  {
    id: "franco-booth-visitors",
    src: "/events/franco-tech/franco-booth-visitors.webp",
    fullSrc: "/events/franco-tech/franco-booth-visitors-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "Community",
    dateLabel: "15 November 2026",
    title: "Posing under the booth arch",
    caption: "Five people pose at the RayuCode booth during Franco tech.",
    story:
      "Five young people stop for a photo in front of the purple-lit booth arch, with the big screen behind them and the exhibition hall around. Open to students, developers and curious passers-by alike, the booth was a place to meet the people behind a made-in-Cambodia coding agent.",
    alt: "Five young people pose in front of the purple-lit arch of the RayuCode booth, with the big screen behind them and the exhibition hall around.",
  },
  {
    id: "franco-team-at-booth",
    src: "/events/franco-tech/franco-team-at-booth.webp",
    fullSrc: "/events/franco-tech/franco-team-at-booth-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "Team",
    dateLabel: "16 November 2026",
    title: "The last day at the booth",
    caption: "Four people pose at the RayuCode booth on the final day of Franco tech.",
    story:
      "Four people in white shirts and jackets pose at the booth on 16 November, the final day of Franco tech, with the product screen and golden-carpeted aisle behind them. Across the three days of the event, the booth put a made-in-Cambodia, open-source coding agent in front of developers, students and businesses.",
    alt: "Four people in white shirts and jackets stand in a row at the RayuCode booth, with a purple-lit arch and product screen behind them and a golden-carpeted aisle beside them.",
  },
  {
    id: "franco-tech-group",
    src: "/events/franco-tech/franco-tech-group.webp",
    fullSrc: "/events/franco-tech/franco-tech-group-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "Community",
    dateLabel: "16 November 2026",
    title: "Closing group at the Franco tech backdrop",
    caption: "Five people close out Franco tech with a group photo at the official backdrop.",
    story:
      "Five people close out Franco tech with a group photo in front of the event’s official backdrop: Le Salon de l’Innovation en marge du 20ᵉ Sommet de la Francophonie, 14–16 November 2026, Phnom Penh. The three days connected RayuCode, an open-source coding agent made in Cambodia, with developers, students and businesses.",
    alt: "Five people pose in a row on a golden and red carpet in front of a white Franco tech backdrop showing the event logo, trilingual event text and the dates 14–16 November 2026, Phnom Penh.",
  },
];

export const EVENT_META = {
  name: "Franco tech",
  fullName: "Franco tech · Le Salon de l’Innovation en marge du 20ᵉ Sommet de la Francophonie",
  dates: "14–16 November 2026",
  location: "Phnom Penh, Cambodia",
};

/** Khmer copy for the same curated moments and event facts. */
export const EVENT_META_KM = {
  name: "Franco tech",
  fullName: "Franco tech · Le Salon de l’Innovation en marge du 20ᵉ Sommet de la Francophonie",
  dates: "14–16 វិច្ឆិកា 2026",
  location: "រាជធានីភ្នំពេញ កម្ពុជា",
};

export const EVENT_MOMENTS_KM: EventMoment[] = [
  {
    id: "franco-booth-team",
    src: "/events/franco-tech/franco-booth-team.webp",
    fullSrc: "/events/franco-tech/franco-booth-team-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "ក្រុមការងារ",
    dateLabel: "15 វិច្ឆិកា 2026",
    title: "នៅស្តង់ រាយុកូដ",
    caption: "មនុស្សបីនាក់ថតរូបនៅស្តង់ រាយុកូដ នៅមុខផ្ទាំងខាងក្រោយ Franco tech។",
    story:
      "ខាងក្រោយក្រុមនេះ ឆ្លងកាត់ពន្លឺពណ៌ស្វាយមួយមានដាក់ឡូហ្គោ រាយុកូដ ពីលើអេក្រង់ធំដែលបង្ហាញគេហទំព័រ រាយុកូដ ជាមួយផ្ទាំងខាងក្រោយ Franco tech នៅជាប់គ្នា។ សម្រាប់ក្រុមការងារដែលកំពុងបង្កើតភ្នាក់ងារសរសេរកូដបើកចំហនៅកម្ពុជា ស្តង់នេះជាកន្លែងបង្ហាញឲ្យអ្នកអភិវឌ្ឍន៍ និស្សិត និងអាជីវកម្មមើលឃើញផ្ទាល់ថា AI ដែលមានតម្លៃសមរម្យមានរូបរាងបែបណា។",
    alt: "មនុស្សបីនាក់ពាក់ខ្សែយួរក ថតរូបនៅស្តង់ រាយុកូដ ក្បែរផ្ទាំង Franco tech ដែលបោះពុម្ពឈ្មោះព្រឹត្តិការណ៍ និងកាលបរិច្ឆេទ 14–16 វិច្ឆិកា 2026 ជាមួយឡូហ្គោ រាយុកូដ ពីលើអេក្រង់ធំដែលបង្ហាញទំព័រតម្លៃ។",
  },
  {
    id: "franco-booth-wide",
    src: "/events/franco-tech/franco-booth-wide.webp",
    fullSrc: "/events/franco-tech/franco-booth-wide-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "ស្តង់",
    dateLabel: "16 វិច្ឆិកា 2026",
    title: "ស្តង់នៅលើវេទិកាពិព័រណ៍",
    caption: "ទិដ្ឋភាពទូលាយនៃស្តង់ រាយុកូដ នៅលើវេទិកាពិព័រណ៍ Franco tech។",
    story:
      "ទិដ្ឋភាពទូលាយបង្ហាញស្តង់នៅលើវេទិកាពិព័រណ៍៖ ឆ្លងកាត់ពន្លឺពណ៌ស្វាយដែលមានឡូហ្គោ រាយុកូដ និងអេក្រង់ធំ បដាឈរមួយ និងមនុស្សពីរនាក់ឈរក្បែរបញ្ជរពណ៌ស។ នៅលើកម្រាលពណ៌មាសនៃសាលពិព័រណ៍ ស្តង់នេះត្រូវបានរៀបចំឲ្យទាក់ភ្នែកអ្នកដែលដើរតាមច្រក Franco tech។",
    alt: "ទិដ្ឋភាពទូលាយនៃស្តង់ រាយុកូដ ដែលមានឆ្លងកាត់ពន្លឺពណ៌ស្វាយ អេក្រង់ធំ បដាឈរពណ៌ក្រហមនៅខាងឆ្វេង មនុស្សពីរនាក់ឈរក្បែរបញ្ជរពណ៌ស ស្លាក “Francotech” នៅខាងស្តាំ និងកម្រាលលំនាំពណ៌មាសពាសពេញសាល។",
  },
  {
    id: "franco-booth-screen",
    src: "/events/franco-tech/franco-booth-screen.webp",
    fullSrc: "/events/franco-tech/franco-booth-screen-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "ក្រុមការងារ",
    dateLabel: "16 វិច្ឆិកា 2026",
    title: "នៅមុខអេក្រង់ផលិតផល",
    caption: "មនុស្សបីនាក់ថតរូបនៅមុខអេក្រង់ធំនៅស្តង់ រាយុកូដ។",
    story:
      "អេក្រង់ធំរបស់ស្តង់បើកគេហទំព័រ រាយុកូដ និងកម្រិតតម្លៃរបស់វា ដោយមានឡូហ្គោ រាយុកូដ ដាក់លើឆ្លងកាត់ពីលើ និងបដា Francotech នៅជាប់គ្នា។ ការដាក់ផលិតផលខ្លួនឯងលើអេក្រង់ ធ្វើឲ្យអ្នកទស្សនានៅ Franco tech មើលឃើញភ្នាក់ងារសរសេរកូដបើកចំហនេះក្នុងមួយក្រឡេក។",
    alt: "មនុស្សបីនាក់ឈរនៅមុខអេក្រង់ធំដែលបង្ហាញទំព័រតម្លៃនៃគេហទំព័រ រាយុកូដ ក្រោមឡូហ្គោ រាយុកូដ លើឆ្លងកាត់ស្តង់ពន្លឺពណ៌ស្វាយ និងស្លាកពណ៌ខៀវ “Francotech” នៅខាងស្តាំ។",
  },
  {
    id: "franco-screen-demo",
    src: "/events/franco-tech/franco-screen-demo.webp",
    fullSrc: "/events/franco-tech/franco-screen-demo-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "បង្ហាញផ្ទាល់",
    dateLabel: "16 វិច្ឆិកា 2026",
    title: "អានតម្លៃនៅលើអេក្រង់ធំ",
    caption: "មនុស្សបីនាក់ប្រមូលផ្តុំគ្នានៅអេក្រង់ធំរបស់ស្តង់អំឡុង Franco tech។",
    story:
      "មនុស្សបីនាក់ឈរជិតអេក្រង់ធំរបស់ស្តង់ ដែលគេហទំព័រ រាយុកូដ បើកនៅកម្រិតតម្លៃក្រោមឡូហ្គោ រាយុកូដ។ ជាមួយកញ្ចប់តម្លៃនៅលើអេក្រង់ អ្នកទស្សនាអាចឃើញផ្ទាល់នៅស្តង់ថាភ្នាក់ងារសរសេរកូដបើកចំហនេះរួមមានអ្វីខ្លះ និងថ្លៃប៉ុន្មាន។",
    alt: "មនុស្សបីនាក់ដែលឃើញពីខាងក្រោយ និងពីចំហៀង មើលឡើងទៅអេក្រង់ធំនៅស្តង់ រាយុកូដ ដែលបង្ហាញទំព័រតម្លៃមានជួរឈរកម្រិត ក្រោមឡូហ្គោ រាយុកូដ និងក្បែរស្លាក “Francotech”។",
  },
  {
    id: "franco-live-walkthrough",
    src: "/events/franco-tech/franco-live-walkthrough.webp",
    fullSrc: "/events/franco-tech/franco-live-walkthrough-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "បង្ហាញផ្ទាល់",
    dateLabel: "16 វិច្ឆិកា 2026",
    title: "ការបង្ហាញផ្ទាល់នៅអេក្រង់ធំ",
    caption: "អ្នកបង្ហាញចង្អុលទៅអេក្រង់ធំរបស់ស្តង់ ខណៈអ្នកទស្សនាមួយក្រុមកំពុងមើល។",
    story:
      "សមាជិកក្រុមម្នាក់លើកដៃទៅអេក្រង់ធំរបស់ស្តង់ ដើម្បីនាំអ្នកទស្សនាមួយក្រុមមើលចុះកម្មវិធី ដោយមានផ្ទាំងខាងក្រោយ Franco tech នៅពីក្រោយពួកគេ។ ការបង្ហាញភ្នាក់ងារសរសេរកូដ រាយុកូដ ផ្ទាល់ ជាជាងគ្រាន់តែពិពណ៌នា គឺជារបៀបដែលក្រុមការងារពន្យល់អំពី AI បើកចំហ និងមានតម្លៃសមរម្យជាក់ស្តែង។",
    alt: "អ្នកបង្ហាញពាក់អាវក្រៅពណ៌ខ្មៅ ដែលឃើញពីខាងក្រោយ ចង្អុលទៅអេក្រង់ធំនៅស្តង់ រាយុកូដ ខណៈអ្នកទស្សនាមួយក្រុមកំពុងមើល ដោយមានផ្ទាំងខាងក្រោយ Franco tech នៅពីក្រោយពួកគេ។",
  },
  {
    id: "franco-counter-chat",
    src: "/events/franco-tech/franco-counter-chat.webp",
    fullSrc: "/events/franco-tech/franco-counter-chat-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "សហគមន៍",
    dateLabel: "14 វិច្ឆិកា 2026",
    title: "ថ្ងៃបើកនៅបញ្ជរ",
    caption: "មនុស្សពីរនាក់សន្ទនានៅបញ្ជរស្តង់ រាយុកូដ នៅថ្ងៃបើក Franco tech។",
    story:
      "នៅថ្ងៃទី 14 វិច្ឆិកា ជាថ្ងៃបើក Franco tech មនុស្សពីរនាក់ឈប់នៅបញ្ជរស្តង់ដើម្បីសន្ទនា ក្បែរកុំព្យូទ័រយួរដៃបើក និងអេក្រង់របស់ស្តង់។ ការសន្ទនានៅបញ្ជរគឺជាកន្លែងដែលក្រុមការងារជួបអ្នកអភិវឌ្ឍន៍ និស្សិត និងភ្ញៀវអាជីវកម្មផ្ទាល់មុខ។",
    alt: "មនុស្សពីរនាក់សន្ទនាគ្នានៅបញ្ជរស្តង់ រាយុកូដ — ម្នាក់ពាក់អាវពណ៌ខៀវស្រាលឈរពីក្រោយបញ្ជរ ម្នាក់ទៀតពាក់អាវក្រៅពណ៌ខ្មៅពាក់ខ្សែយួរកឈរនៅខាងមុខ — ជាមួយកុំព្យូទ័រយួរដៃលើបញ្ជរ និងស្លាក “Francotech” នៅពីលើ។",
  },
  {
    id: "franco-counter-laptop",
    src: "/events/franco-tech/franco-counter-laptop.webp",
    fullSrc: "/events/franco-tech/franco-counter-laptop-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "សហគមន៍",
    dateLabel: "16 វិច្ឆិកា 2026",
    title: "និយាយពន្យល់គ្នានៅបញ្ជរ",
    caption: "ភ្ញៀវ និងសមាជិកក្រុមសន្ទនាគ្នានៅបញ្ជរស្តង់ ក្បែរកុំព្យូទ័រយួរដៃ។",
    story:
      "ភ្ញៀវម្នាក់ដែលពាក់កាបូបស្ពាយសន្ទនាជាមួយសមាជិកក្រុមម្នាក់នៅបញ្ជរស្តង់ ដោយមានក្តារចុច និងកុំព្យូទ័រយួរដៃនៅខាងមុខ។ រាល់ការឈប់នៅបញ្ជរគឺជាឱកាសឆ្លើយសំណួរអំពី រាយុកូដ — ភ្នាក់ងារសរសេរកូដបើកចំហដែលបង្កើតនៅកម្ពុជា — និងរបៀបដែល AI ដែលមានតម្លៃសមរម្យអាចសម្របទៅនឹងលំហូរការងាររបស់អ្នកអភិវឌ្ឍន៍ ឬនិស្សិត។",
    alt: "មនុស្សម្នាក់ពាក់អាវយឺតពណ៌សជាមួយកាបូបស្ពាយ ឃើញពីចំហៀង សន្ទនាជាមួយសមាជិកក្រុមម្នាក់ពាក់អាវក្រៅពណ៌ខ្មៅនៅបញ្ជរស្តង់ រាយុកូដ ដោយមានក្តារចុចនៅខាងមុខ និងអេក្រង់ធំនៅពីក្រោយ។",
  },
  {
    id: "franco-booth-visitors",
    src: "/events/franco-tech/franco-booth-visitors.webp",
    fullSrc: "/events/franco-tech/franco-booth-visitors-full.webp",
    width: 720,
    height: 960,
    fullWidth: 1200,
    fullHeight: 1600,
    tag: "សហគមន៍",
    dateLabel: "15 វិច្ឆិកា 2026",
    title: "ថតរូបក្រោមឆ្លងកាត់ស្តង់",
    caption: "មនុស្សប្រាំនាក់ថតរូបនៅស្តង់ រាយុកូដ អំឡុង Franco tech។",
    story:
      "យុវជនប្រាំនាក់ឈប់ថតរូបនៅមុខឆ្លងកាត់ពន្លឺពណ៌ស្វាយរបស់ស្តង់ ដោយមានអេក្រង់ធំនៅពីក្រោយ និងសាលពិព័រណ៍នៅជុំវិញ។ ស្តង់នេះបើកចំហសម្រាប់ទាំងនិស្សិត អ្នកអភិវឌ្ឍន៍ និងអ្នកដើរឆ្លងកាត់ដែលចង់ដឹង ជាកន្លែងជួបមនុស្សដែលនៅពីក្រោយភ្នាក់ងារសរសេរកូដដែលបង្កើតនៅកម្ពុជា។",
    alt: "យុវជនប្រាំនាក់ថតរូបនៅមុខឆ្លងកាត់ពន្លឺពណ៌ស្វាយនៃស្តង់ រាយុកូដ ដោយមានអេក្រង់ធំនៅពីក្រោយ និងសាលពិព័រណ៍នៅជុំវិញ។",
  },
  {
    id: "franco-team-at-booth",
    src: "/events/franco-tech/franco-team-at-booth.webp",
    fullSrc: "/events/franco-tech/franco-team-at-booth-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "ក្រុមការងារ",
    dateLabel: "16 វិច្ឆិកា 2026",
    title: "ថ្ងៃចុងក្រោយនៅស្តង់",
    caption: "មនុស្សបួននាក់ថតរូបនៅស្តង់ រាយុកូដ នៅថ្ងៃចុងក្រោយនៃ Franco tech។",
    story:
      "មនុស្សបួននាក់ក្នុងអាវពណ៌ស និងអាវក្រៅថតរូបនៅស្តង់នៅថ្ងៃទី 16 វិច្ឆិកា ជាថ្ងៃចុងក្រោយនៃ Franco tech ដោយមានអេក្រង់ផលិតផល និងច្រកកម្រាលពណ៌មាសនៅពីក្រោយ។ ក្នុងរយៈពេលបីថ្ងៃនៃព្រឹត្តិការណ៍ ស្តង់នេះបាននាំភ្នាក់ងារសរសេរកូដបើកចំហដែលបង្កើតនៅកម្ពុជា ទៅជួបអ្នកអភិវឌ្ឍន៍ និស្សិត និងអាជីវកម្ម។",
    alt: "មនុស្សបួននាក់ក្នុងអាវពណ៌ស និងអាវក្រៅឈរតម្រៀបគ្នានៅស្តង់ រាយុកូដ ដោយមានឆ្លងកាត់ពន្លឺពណ៌ស្វាយ និងអេក្រង់ផលិតផលនៅពីក្រោយ និងច្រកកម្រាលពណ៌មាសនៅក្បែរ។",
  },
  {
    id: "franco-tech-group",
    src: "/events/franco-tech/franco-tech-group.webp",
    fullSrc: "/events/franco-tech/franco-tech-group-full.webp",
    width: 960,
    height: 720,
    fullWidth: 1600,
    fullHeight: 1200,
    tag: "សហគមន៍",
    dateLabel: "16 វិច្ឆិកា 2026",
    title: "ថតរូបក្រុមបញ្ចប់នៅផ្ទាំង Franco tech",
    caption: "មនុស្សប្រាំនាក់បញ្ចប់ Franco tech ដោយថតរូបក្រុមនៅផ្ទាំងខាងក្រោយផ្លូវការ។",
    story:
      "មនុស្សប្រាំនាក់បញ្ចប់ Franco tech ដោយថតរូបក្រុមនៅមុខផ្ទាំងខាងក្រោយផ្លូវការរបស់ព្រឹត្តិការណ៍៖ Le Salon de l’Innovation en marge du 20ᵉ Sommet de la Francophonie, 14–16 វិច្ឆិកា 2026, រាជធានីភ្នំពេញ។ បីថ្ងៃនេះបានភ្ជាប់ រាយុកូដ ភ្នាក់ងារសរសេរកូដបើកចំហដែលបង្កើតនៅកម្ពុជា ជាមួយអ្នកអភិវឌ្ឍន៍ និស្សិត និងអាជីវកម្ម។",
    alt: "មនុស្សប្រាំនាក់ថតរូបឈរតម្រៀបគ្នាលើកម្រាលពណ៌មាស និងក្រហម នៅមុខផ្ទាំង Franco tech ពណ៌សដែលបង្ហាញឡូហ្គោព្រឹត្តិការណ៍ អក្សរព្រឹត្តិការណ៍បីភាសា និងកាលបរិច្ឆេទ 14–16 វិច្ឆិកា 2026 រាជធានីភ្នំពេញ។",
  },
];
