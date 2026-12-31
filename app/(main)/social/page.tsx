import type { ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { pageMetadata } from '@/lib/pageMetadata'
import { LINKS } from '@/lib/site'
import AuroraField from '../_home/AuroraField'
import LocalText from '../components/LocalText'
import SocialMotion from './SocialMotion'
import s from './social.module.css'

export const metadata = pageMetadata({
  title: 'Follow RayuCode',
  description:
    'Follow RayuCode across social platforms. Join the community on Telegram, get updates on X, watch demos on TikTok, and connect on LinkedIn and Facebook.',
  path: '/social',
  fullTitle: true,
})

interface SocialRow {
  name: string
  nameKm?: string
  handle: string
  description: string
  descriptionKm: string
  /** Omitted when a channel is retired: the row then renders as plain text. */
  url?: string
  tag: string
  tagKm: string
  /** One row carries the page's single primary action. */
  primary?: boolean
  icon: ReactNode
}

interface SocialGroup {
  id: string
  title: string
  titleKm: string
  rows: SocialRow[]
}

const GROUPS: SocialGroup[] = [
  {
    id: 'release-alerts',
    title: 'Release alerts',
    titleKm: 'ការជូនដំណឹងអំពីការចេញផ្សាយ',
    rows: [
      {
        name: 'Telegram',
        handle: '@rayu_code',
        description:
          'Join the official Rayu Telegram channel — instant release alerts, tips, and direct support.',
        descriptionKm:
          'ចូលរួមឆានែល Telegram ផ្លូវការរបស់ Rayu — ដំណឹងចេញផ្សាយភ្លាមៗ គន្លឹះ និងជំនួយផ្ទាល់។',
        url: 'https://t.me/rayu_code',
        tag: 'Channel',
        tagKm: 'ឆានែល',
        icon: (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
          </svg>
        ),
      },
      {
        name: 'X',
        handle: '@RayuCode',
        description:
          'Real-time updates, engineering threads, and announcements — follow us on X.',
        descriptionKm:
          'ព័ត៌មានបន្តផ្ទាល់ ខ្សែស្រឡាយវិស្វកម្ម និងសេចក្តីប្រកាស — តាមដានយើងនៅ X។',
        url: 'https://x.com/RayuCode',
        tag: 'Social',
        tagKm: 'បណ្តាញសង្គម',
        icon: (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
          </svg>
        ),
      },
      {
        name: 'Facebook',
        handle: '@rayucode',
        description:
          'Official Rayu page — product updates, engineering blog posts, and community highlights.',
        descriptionKm:
          'ទំព័រ Rayu ផ្លូវការ — ព័ត៌មានផលិតផល អត្ថបទប្លុកវិស្វកម្ម និងចំណុចលេចធ្លោរបស់សហគមន៍។',
        url: 'https://www.facebook.com/profile.php?id=61564054611610',
        tag: 'Page',
        tagKm: 'ទំព័រ',
        icon: (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
        ),
      },
    ],
  },
  {
    id: 'community',
    title: 'Community and questions',
    titleKm: 'សហគមន៍ និងសំណួរ',
    rows: [
      {
        name: 'Facebook Community',
        nameKm: 'សហគមន៍ Facebook',
        handle: 'Rayu Group',
        description:
          'Join the Rayu Facebook community group — share projects, ask questions, and connect with other agents.',
        descriptionKm:
          'ចូលរួមក្រុមសហគមន៍ Facebook របស់ Rayu — ចែករំលែកគម្រោង សួរសំណួរ និងភ្ជាប់ទំនាក់ទំនងជាមួយភ្នាក់ងារផ្សេងទៀត។',
        url: 'https://web.facebook.com/profile.php?id=61592287434285',
        tag: 'Group',
        tagKm: 'ក្រុម',
        primary: true,
        icon: (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.486 2 2 6.486 2 12c0 1.846.504 3.575 1.383 5.062L2 22l5.062-1.383A9.969 9.969 0 0 0 12 22c5.514 0 10-4.486 10-10S17.514 2 12 2zm0 18a7.95 7.95 0 0 1-4.07-1.108l-.292-.174-2.998.814.814-2.998-.174-.292A7.95 7.95 0 0 1 4 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8zm4.496-5.839c-.246-.123-1.457-.718-1.684-.799-.227-.081-.392-.123-.557.123-.165.246-.64.799-.786.964-.144.165-.288.186-.534.062-.246-.123-1.037-.382-1.974-1.219-.727-.65-1.221-1.451-1.365-1.697-.144-.246-.016-.379.108-.502.11-.11.246-.288.37-.432.123-.144.165-.246.246-.41.081-.165.041-.31-.021-.432-.062-.123-.557-1.343-.764-1.836-.202-.48-.407-.414-.557-.422-.144-.008-.31-.008-.474-.008-.165 0-.432.062-.659.31-.227.246-.864.843-.864 2.053 0 1.21.885 2.377 1.008 2.542.123.165 1.742 2.66 4.218 3.729.588.254 1.045.406 1.402.519.59.189 1.127.163 1.544.099.466-.071 1.457-.595 1.663-1.168.206-.573.206-1.064.144-1.168-.061-.104-.227-.166-.473-.289z" />
          </svg>
        ),
      },
    ],
  },
  {
    id: 'demos',
    title: 'Demos and tips',
    titleKm: 'ការបង្ហាញ និងគន្លឹះ',
    rows: [
      {
        name: 'TikTok',
        handle: '@rayucode.com',
        description:
          'Watch short demos, engineering tips, and behind-the-scenes builds — Rayu in action.',
        descriptionKm:
          'មើលការបង្ហាញខ្លីៗ គន្លឹះវិស្វកម្ម និងការសាងសង់នៅខាងក្រោយឆាក — Rayu ក្នុងសកម្មភាព។',
        url: 'https://www.tiktok.com/@rayucode.com?lang=en',
        tag: 'Video',
        tagKm: 'វីដេអូ',
        icon: (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
          </svg>
        ),
      },
    ],
  },
  {
    id: 'founder',
    title: 'Founder updates',
    titleKm: 'ព័ត៌មានពីស្ថាបនិក',
    rows: [
      {
        name: 'LinkedIn',
        handle: 'Rayu Choeng',
        description:
          'Connect with the founder and engineering team — career updates, deep dives, and company news.',
        descriptionKm:
          'ភ្ជាប់ទំនាក់ទំនងជាមួយស្ថាបនិក និងក្រុមវិស្វកម្ម — ព័ត៌មានអាជីព ការវិភាគស៊ីជម្រៅ និងព័ត៌មានក្រុមហ៊ុន។',
        url: 'https://www.linkedin.com/in/rayu-choeng-351243335/?isSelfProfile=true',
        tag: 'Network',
        tagKm: 'បណ្តាញ',
        icon: (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
        ),
      },
    ],
  },
]

function RowInner({
  social,
  primaryLabel,
  primaryLabelKm,
}: {
  social: SocialRow
  primaryLabel?: string
  primaryLabelKm?: string
}) {
  return (
    <>
      <span className={s.node} aria-hidden="true">
        {social.icon}
      </span>
      <span className={s.rowBody}>
        <span className={s.top}>
          <span className={s.name}>
            <LocalText en={social.name} km={social.nameKm ?? social.name} />
          </span>
          <span className={s.handle}>{social.handle}</span>
          <span className={s.tag}>
            <LocalText en={social.tag} km={social.tagKm} />
          </span>
        </span>
        <span className={s.desc}>
          <LocalText en={social.description} km={social.descriptionKm} />
        </span>
      </span>
      <span className={`${s.follow}${social.primary ? ` ${s.followPrimary}` : ''}`}>
        {social.primary && primaryLabel ? (
          <LocalText en={primaryLabel} km={primaryLabelKm ?? primaryLabel} />
        ) : (
          <LocalText en="Follow" km="តាមដាន" />
        )}
        {social.url && <ArrowUpRight size={15} aria-hidden="true" />}
        {social.url && (
          <span className="sr-only">
            {' '}
            <LocalText
              en={`${social.name} (opens in a new tab)`}
              km={`${social.name} (បើកក្នុងផ្ទាំងថ្មី)`}
            />
          </span>
        )}
      </span>
    </>
  )
}

export default function SocialPage() {
  return (
    <main className={s.page}>
      <section className={s.hero} aria-labelledby="social-title">
        <AuroraField variant="section" intensity={0.4} />
        <div className={`c ${s.heroInner}`}>
          <header className={s.head}>
            <h1 id="social-title" className={s.title}>
              <LocalText
                en="Pick the room that fits your question."
                km="ជ្រើសរើសបន្ទប់ដែលត្រូវនឹងសំណួររបស់អ្នក។"
              />
            </h1>
            <p className={s.lead}>
              <LocalText
                en="Rayu release alerts, community help, demos and founder notes each live in one place. Follow the rooms you need."
                km="ការជូនដំណឹងអំពីការចេញផ្សាយរបស់ Rayu ជំនួយសហគមន៍ ការបង្ហាញ និងកំណត់ចំណាំស្ថាបនិក ស្ថិតនៅកន្លែងតែមួយ។ តាមដានបន្ទប់ដែលអ្នកត្រូវការ។"
              />
            </p>
          </header>
        </div>
      </section>

      <div className={`c ${s.body}`}>
        <SocialMotion className={s.motion}>
          <div className={s.groups}>
            {GROUPS.map((group) => (
              <section
                key={group.id}
                className={s.group}
                aria-labelledby={`social-${group.id}`}
                data-soc-reveal=""
              >
                <h2 id={`social-${group.id}`} className={s.groupTitle}>
                  <LocalText en={group.title} km={group.titleKm} />
                </h2>
                <ul className={s.rows}>
                  {group.rows.map((social) =>
                    social.url ? (
                      <li key={social.name}>
                        <a
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${s.row}${social.primary ? ` ${s.rowPrimary}` : ''}`}
                          data-soc-spot=""
                        >
                          <RowInner
                            social={social}
                            primaryLabel="Join the community group"
                            primaryLabelKm="ចូលរួមក្រុមសហគមន៍"
                          />
                        </a>
                      </li>
                    ) : (
                      <li key={social.name}>
                        <div className={`${s.row} ${s.rowRetired}`}>
                          <RowInner social={social} />
                        </div>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            ))}
          </div>

          <aside className={s.note} aria-labelledby="social-contribute" data-soc-reveal="">
            <p className={s.noteKicker}>
              <LocalText en="Contribute" km="ចូលរួមចំណែក" />
            </p>
            <h2 id="social-contribute" className={s.noteTitle}>
              <LocalText
                en="Found a bug, or want to contribute?"
                km="រកឃើញកំហុស ឬចង់ចូលរួមចំណែក?"
              />
            </h2>
            <p className={s.noteBody}>
              <LocalText
                en={
                  <>
                    The terminal program and its engine live in the open.{' '}
                    <a href={LINKS.engineSource} target="_blank" rel="noopener noreferrer">
                      Visit the GitHub repository
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>{' '}
                    to open an issue or send a pull request.
                  </>
                }
                km={
                  <>
                    កម្មវិធី terminal និងម៉ាស៊ីនរបស់វានៅបើកចំហ។{' '}
                    <a href={LINKS.engineSource} target="_blank" rel="noopener noreferrer">
                      ចូលមើលឃ្លាំង GitHub
                      <span className="sr-only"> (បើកក្នុងផ្ទាំងថ្មី)</span>
                    </a>{' '}
                    ដើម្បីបើកបញ្ហា ឬផ្ញើ pull request។
                  </>
                }
              />
            </p>
          </aside>
        </SocialMotion>
      </div>
    </main>
  )
}
