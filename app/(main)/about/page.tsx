import type { Metadata } from 'next'
import Link from 'next/link'
import { Accessibility, Compass, Eye, HandCoins, Lightbulb, Mail, MapPin, Sparkles, UserRound, Users } from 'lucide-react'
import Glyph from '../_home/Glyph'
import s from './about.module.css'

export const metadata: Metadata = {
  title: 'About RayuCode',
  description: 'RayuCode is built so the latest AI is accessible and affordable for everyone. Read the vision, mission, and five values behind Rayu.',
  alternates: { canonical: 'https://rayucode.com/about' },
  openGraph: {
    title: 'About RayuCode',
    description: 'RayuCode is built so the latest AI is accessible and affordable for everyone. Read the vision, mission, and five values behind Rayu.',
    url: 'https://rayucode.com/about',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'About RayuCode' }],
  },
}

/** The five commitments, in the order they appear in the connected ledger. */
const VALUES = [
  { name: 'Accessibility', body: 'The latest AI should be within reach of everyone, everywhere.', Icon: Accessibility },
  { name: 'Affordability', body: 'Powerful tools should not carry enterprise prices.', Icon: HandCoins },
  { name: 'Innovation', body: 'Keep making AI more capable, more useful, and simpler to use.', Icon: Lightbulb },
  { name: 'Empowerment', body: 'Give developers, students, and businesses what they need to build faster.', Icon: Sparkles },
  { name: 'Community First', body: 'Grow with the people who use Rayu, and for the people who need it.', Icon: Users },
] as const

/** The same five words, repeated twice around the closing ring. */
const RING_WORDS = [...VALUES.map((v) => v.name), ...VALUES.map((v) => v.name)]

export default function AboutPage() {
  return (
    <main className={s.page}>
      <div className="c">
        <header className={s.hero}>
          <div className={s.heroGrid}>
            <div className={s.heroCopy}>
              <span className="label"><Glyph kind="ring" />About RayuCode</span>
              <h1 className="d-mega hook">Bringing AI within <em className="s">everyone&rsquo;s</em> reach.</h1>
              <p className="lead">A purpose beyond profit: practical AI for developers, students, and businesses, without financial barriers.</p>
              <div className={s.ctas}>
                <Link className="hbtn hbtn-primary" href="/download">Install Rayu Code <Glyph /></Link>
                <Link className="hbtn hbtn-white" href="/plans">See plans</Link>
              </div>
            </div>
            <div className={s.heroArt} aria-hidden="true">
              <svg className={s.artSvg} viewBox="0 0 400 400" focusable="false">
                <defs>
                  <radialGradient id="about-core-glow">
                    <stop offset="0%" className={s.gradA} />
                    <stop offset="55%" className={s.gradA} />
                    <stop offset="100%" className={s.gradB} />
                  </radialGradient>
                </defs>
                <g className={s.ringA}>
                  <circle className={s.rOuter} cx="200" cy="200" r="176" />
                  <circle className={s.dotA} cx="24" cy="200" r="4" />
                </g>
                <g className={s.ringArcs}>
                  <circle className={s.arcBlue} cx="200" cy="200" r="176" />
                  <circle className={s.arcViolet} cx="200" cy="200" r="176" />
                  <circle className={s.arcAmber} cx="200" cy="200" r="176" />
                </g>
                <circle className={s.coreGlow} cx="200" cy="200" r="118" />
                {/* Spokes tie each touchpoint back to the core. */}
                <g className={s.spokes}>
                  <line className={s.sp1} x1="200" y1="138" x2="200" y2="81" />
                  <line className={s.sp2} x1="259" y1="180.8" x2="313.3" y2="163.2" />
                  <line className={s.sp3} x1="236.4" y1="250.2" x2="269.9" y2="296.3" />
                  <line className={s.sp4} x1="163.6" y1="250.2" x2="130.1" y2="296.3" />
                  <line className={s.sp5} x1="141" y1="180.8" x2="86.8" y2="163.2" />
                </g>
                <circle className={s.rMid} cx="200" cy="200" r="126" />
                <circle className={s.n1} cx="200" cy="74" r="5.5" />
                <circle className={s.n2} cx="319.8" cy="161.1" r="5.5" />
                <circle className={s.n3} cx="274.1" cy="301.9" r="5.5" />
                <circle className={s.n4} cx="125.9" cy="301.9" r="5.5" />
                <circle className={s.n5} cx="80.2" cy="161.1" r="5.5" />
                <circle className={s.rInner} cx="200" cy="200" r="76" />
                <circle className={s.coreHalo} cx="200" cy="200" r="17" />
                <circle className={s.coreDot} cx="200" cy="200" r="6.5" />
              </svg>
              <span className={`${s.artChip} ${s.chipA}`}>Developers</span>
              <span className={`${s.artChip} ${s.chipB}`}>Students</span>
              <span className={`${s.artChip} ${s.chipC}`}>Businesses</span>
              <span className={s.artCore}>Everyone</span>
            </div>
          </div>
        </header>
        <div className={s.accessLine} aria-hidden="true" />
      </div>

      <section className="sec" aria-labelledby="about-vision">
        <div className={`c ${s.pair}`}>
          <div className={s.statement}>
            <span className="label"><Eye size={14} strokeWidth={1.6} aria-hidden="true" />Vision</span>
            <h2 id="about-vision" className="d-lg">Making the latest technology and AI <em className="s">accessible</em> and affordable for everyone.</h2>
            <p className={s.body}>A world where access to advanced AI is not a privilege reserved for large companies or those who can afford expensive tools, but an opportunity available to everyone.</p>
          </div>
          <div className={s.statement}>
            <span className="label"><Compass size={14} strokeWidth={1.6} aria-hidden="true" />Mission</span>
            <h2 className="d-lg">To design, develop, and deliver innovative AI technologies that <em className="s">empower</em> everyone.</h2>
            <p className={s.body}>Practical AI solutions &mdash; through accessibility, affordability, and simplicity &mdash; that help developers, students, and businesses unlock their potential, build faster, and achieve more without financial barriers.</p>
          </div>
        </div>
      </section>

      <section className={s.band} aria-labelledby="about-why">
        <span className={s.bandQuote} aria-hidden="true">&ldquo;</span>
        <div className="c">
          <span className="label"><Glyph kind="cross" />Why we exist</span>
          <h2 id="about-why" className={s.bandStatement}>Technology should empower everyone, not depend on how much they can <em className="s">afford</em>.</h2>
          <p className={s.bandBody}>RayuCode is built with a purpose beyond profit. Everyone deserves access to the latest AI technology regardless of financial background. We continuously innovate to make powerful AI tools more accessible, affordable, and useful &mdash; so you can build like industry leaders without enterprise prices.</p>
        </div>
      </section>

      <section className="sec" aria-labelledby="about-values">
        <div className="c">
          <div className="sec-head">
            <span className="label"><Glyph kind="ring" />Core values</span>
            <h2 id="about-values" className="d-lg">Five commitments, one <em className="s">connected</em> promise.</h2>
            <p className="lead">Each value is part of the same idea: AI that belongs to everyone, not just those who can pay for it.</p>
          </div>
          <div className={`${s.ledgerWrap} rv`}>
            <span className={s.spine} aria-hidden="true" />
            <ul className={s.ledger}>
              {VALUES.map(({ name, body, Icon }) => (
                <li className={s.row} key={name}>
                  <span className={s.node} aria-hidden="true">
                    <Icon size={18} strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <div className={s.rowText}>
                    <h3>{name}</h3>
                    <p>{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="about-origin">
        <div className="c">
          <span className="label"><Glyph kind="cross" />Origins</span>
          <h2 id="about-origin" className={s.originTitle}>Where RayuCode comes from.</h2>
          <dl className={s.origin}>
            <div className={s.originItem}>
              <dt><UserRound size={13} strokeWidth={1.6} aria-hidden="true" />Founder</dt>
              <dd>Choeng Rayu, Founder &amp; CEO</dd>
            </div>
            <div className={s.originItem}>
              <dt><MapPin size={13} strokeWidth={1.6} aria-hidden="true" />Made in</dt>
              <dd>Cambodia</dd>
            </div>
            <div className={s.originItem}>
              <dt><Mail size={13} strokeWidth={1.6} aria-hidden="true" />Contact</dt>
              <dd>
                <a href="mailto:support@rayucode.com">support@rayucode.com</a>
                <br />
                <a href="https://t.me/rayucode" target="_blank" rel="noopener noreferrer">t.me/rayucode</a>
                <br />
                <a href="https://t.me/rayu_code" target="_blank" rel="noopener noreferrer">t.me/rayu_code</a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className={`sec ${s.close}`} aria-labelledby="about-belief">
        <div className="c">
          <div className={s.orbit}>
            <svg className={s.ring} viewBox="0 0 640 640" aria-hidden="true" focusable="false">
              <defs>
                <path id="about-orbit-path" d="M320,320 m-280,0 a280,280 0 1,1 560,0 a280,280 0 1,1 -560,0" />
              </defs>
              <text className={s.ringText}>
                <textPath href="#about-orbit-path" textLength="1750" lengthAdjust="spacing">
                  {RING_WORDS.map((word, i) => (
                    <tspan key={`${word}-${i}`} className={word === 'Community First' ? s.hl : undefined}>
                      {word}{' · '}
                    </tspan>
                  ))}
                </textPath>
              </text>
            </svg>
            <div className={s.orbitInner}>
              <div className={s.beliefWrap}>
                <h2 id="about-belief" className={s.belief}>The Future of AI Should <em className="s">Belong</em> to Everyone.</h2>
              </div>
              <p className={s.tagline}>RayuCode &mdash; Bringing AI Within Everyone&rsquo;s Reach.</p>
              <div className={s.ctas}>
                <Link className="hbtn hbtn-primary" href="/download">Install Rayu Code <Glyph /></Link>
                <Link className="hbtn hbtn-white" href="/plans">See plans</Link>
              </div>
              <svg className={s.closeArc} viewBox="0 0 320 60" aria-hidden="true" focusable="false">
                <path className={s.arcPath} d="M8,56 Q160,14 312,56" />
                <circle className={s.arcDot} cx="68.8" cy="42.6" r="2.6" />
                <circle className={s.arcDot} cx="114.4" cy="36.9" r="2.6" />
                <circle className={`${s.arcDot} ${s.arcDotOn}`} cx="160" cy="35" r="3" />
                <circle className={s.arcDot} cx="205.6" cy="36.9" r="2.6" />
                <circle className={s.arcDot} cx="251.2" cy="42.6" r="2.6" />
              </svg>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
