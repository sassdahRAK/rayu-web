import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Connect — Rayu',
  description:
    'Follow Rayu across social platforms. Join the community on Telegram, get updates on X, watch demos on TikTok, and connect on LinkedIn and Facebook.',
  openGraph: {
    title: 'Connect — Rayu',
    description:
      'Follow Rayu across social platforms. Join the community on Telegram, get updates on X, watch demos on TikTok, and connect on LinkedIn and Facebook.',
  },
}

const socials = [
  {
    name: 'Facebook',
    handle: '@rayucode',
    description:
      'Official Rayu page — product updates, engineering blog posts, and community highlights.',
    url: 'https://www.facebook.com/profile.php?id=61564054611610',
    tag: 'Page',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    name: 'Facebook Community',
    handle: 'Rayu Group',
    description:
      'Join the Rayu Facebook community group — share projects, ask questions, and connect with other agents.',
    url: 'https://web.facebook.com/profile.php?id=61592287434285',
    tag: 'Group',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
        <path d="M12 2C6.486 2 2 6.486 2 12c0 1.846.504 3.575 1.383 5.062L2 22l5.062-1.383A9.969 9.969 0 0 0 12 22c5.514 0 10-4.486 10-10S17.514 2 12 2zm0 18a7.95 7.95 0 0 1-4.07-1.108l-.292-.174-2.998.814.814-2.998-.174-.292A7.95 7.95 0 0 1 4 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8zm4.496-5.839c-.246-.123-1.457-.718-1.684-.799-.227-.081-.392-.123-.557.123-.165.246-.64.799-.786.964-.144.165-.288.186-.534.062-.246-.123-1.037-.382-1.974-1.219-.727-.65-1.221-1.451-1.365-1.697-.144-.246-.016-.379.108-.502.11-.11.246-.288.37-.432.123-.144.165-.246.246-.41.081-.165.041-.31-.021-.432-.062-.123-.557-1.343-.764-1.836-.202-.48-.407-.414-.557-.422-.144-.008-.31-.008-.474-.008-.165 0-.432.062-.659.31-.227.246-.864.843-.864 2.053 0 1.21.885 2.377 1.008 2.542.123.165 1.742 2.66 4.218 3.729.588.254 1.045.406 1.402.519.59.189 1.127.163 1.544.099.466-.071 1.457-.595 1.663-1.168.206-.573.206-1.064.144-1.168-.061-.104-.227-.166-.473-.289z" />
      </svg>
    ),
  },
  {
    name: 'Telegram',
    handle: '@rayu_code',
    description:
      'Join the official Rayu Telegram channel — instant release alerts, tips, and direct support.',
    url: 'https://t.me/rayu_code',
    tag: 'Channel',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    handle: '@rayucode.com',
    description:
      'Watch short demos, engineering tips, and behind-the-scenes builds — Rayu in action.',
    url: 'https://www.tiktok.com/@rayucode.com?lang=en',
    tag: 'Video',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
        <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
      </svg>
    ),
  },
  {
    name: 'X',
    handle: '@RayuCode',
    description:
      'Real-time updates, engineering threads, and announcements — follow us on X.',
    url: 'https://x.com/RayuCode',
    tag: 'Social',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
        <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    handle: 'Rayu Choeng',
    description:
      'Connect with the founder and engineering team — career updates, deep dives, and company news.',
    url: 'https://www.linkedin.com/in/rayu-choeng-351243335/?isSelfProfile=true',
    tag: 'Network',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
]

export default function SocialPage() {
  return (
    <main className="relative w-full text-slate-100 overflow-x-hidden">
      {/* Ambient background glow */}
      <div
        aria-hidden="true"
        className="absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 w-[280px] sm:w-[420px] lg:w-[600px] h-[200px] sm:h-[320px] bg-[#00d992]/[0.05] sm:bg-[#00d992]/[0.06] blur-[80px] sm:blur-[100px] rounded-full pointer-events-none -z-10"
      />

      <section className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header — tighter on mobile, roomier on desktop */}
        <div className="text-center pt-12 pb-10 sm:pt-24 sm:pb-14">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-[4px] bg-[#1a1a1a] border border-[#3d3a39] mb-4 sm:mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00d992] animate-pulse" />
            <span className="tracking-[1.5px] sm:tracking-[2px] uppercase font-semibold text-[9px] sm:text-[11px] font-mono text-[#00d992]">
              Connect With Us
            </span>
          </div>

          <h1 className="text-[clamp(1.75rem,6vw,3.25rem)] font-normal tracking-[-0.4px] sm:tracking-[-0.65px] text-white leading-[1.12] sm:leading-[1.1]">
            Follow the Build
          </h1>

          <p className="text-[#bdbdbd] text-sm sm:text-lg mt-3 sm:mt-4 leading-relaxed max-w-lg sm:max-w-xl mx-auto">
            Join the Rayu community across platforms — get release updates,
            engineering tips, demos, and behind-the-scenes content.
          </p>
        </div>

        {/* Social Cards — single column on mobile, 2-up from sm, 3-up from lg */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
          {socials.map((social) => (
            <a
              key={social.name}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex items-start gap-3.5 sm:gap-4 p-4 sm:p-5 lg:p-6 rounded-[8px] border border-[#3d3a39] bg-[#101010] hover:border-[#00d992]/50 hover:shadow-[0_0_20px_rgba(0,217,146,0.08)] active:scale-[0.99] transition-all duration-200"
            >
              {/* Icon — 44px touch target on mobile */}
              <div className="flex-shrink-0 w-11 h-11 rounded-[6px] bg-[#1a1a1a] border border-[#3d3a39] flex items-center justify-center text-[#00d992] group-hover:bg-[#00d992]/10 group-hover:border-[#00d992]/40 transition-all duration-200">
                {social.icon}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                {/* Name + tag */}
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm sm:text-base font-semibold text-white tracking-[-0.3px]">
                    {social.name}
                  </h3>
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-mono bg-[#1a1a1a] border border-[#3d3a39] text-[#8b949e] uppercase tracking-wider">
                    {social.tag}
                  </span>
                </div>

                {/* Description — clamp on mobile to keep cards compact */}
                <p className="text-xs sm:text-sm text-[#bdbdbd] mt-1 sm:mt-1.5 leading-relaxed line-clamp-2 sm:line-clamp-none">
                  {social.description}
                </p>

                {/* Handle + arrow */}
                <div className="mt-2 sm:mt-3 flex items-center gap-1 font-mono text-[11px] sm:text-xs text-[#8b949e] group-hover:text-[#00d992] transition-colors duration-200">
                  <span className="truncate">{social.handle}</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 -rotate-45 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200 flex-shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M7 17L17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                </div>
              </div>
            </a>
          ))}
        </div>

        {/* Bottom CTA — full-bleed on mobile, centered card on desktop */}
        <div className="mt-10 sm:mt-14 text-center pb-16 sm:pb-24">
          <div className="flex flex-col items-center gap-3 p-5 sm:p-8 rounded-[8px] border border-[#3d3a39] bg-[#101010] max-w-lg mx-auto">
            <div className="font-mono text-[10px] sm:text-[11px] tracking-[2px] sm:tracking-[2.52px] text-[#00d992] uppercase font-semibold">
              // JOIN THE COMMUNITY
            </div>
            <p className="text-[#bdbdbd] text-xs sm:text-sm leading-relaxed">
              Want to contribute or report a bug? Check out our{' '}
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00d992] hover:underline font-medium"
              >
                GitHub repository
              </a>{' '}
              or open an issue directly.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
