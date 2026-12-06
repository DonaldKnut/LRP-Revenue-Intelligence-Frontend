import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { HERO_VIDEO_URL, LOGO_URL } from '@/lib/brand'

/** The hero film is heavy, so it is only requested on desktop widths. */
const HERO_VIDEO_QUERY = '(min-width: 900px)'

const FEATURES = [
  {
    title: 'Approved metrics only',
    body: 'Every answer cites its metric, period, source, and freshness. Nothing is invented in the browser.',
  },
  {
    title: 'Geographic clarity',
    body: 'Explore the LGAs and wards your permissions cover, with aggregation thresholds respected.',
  },
  {
    title: 'Forecasts, labelled',
    body: 'Projections and anomaly signals stay marked as such, so decisions stay grounded in what was measured.',
  },
]

const PROVENANCE = [
  { label: 'Metric', value: 'From the approved catalog' },
  { label: 'Period', value: 'Start and end date' },
  { label: 'Source', value: 'Named agency feed' },
  { label: 'Freshness', value: 'Timestamped' },
]

const SAMPLE_BARS = [38, 52, 47, 64, 58, 71, 66, 82]

function useDesktopViewport() {
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== 'undefined' && window.matchMedia(HERO_VIDEO_QUERY).matches,
  )

  useEffect(() => {
    const query = window.matchMedia(HERO_VIDEO_QUERY)
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return isDesktop
}

export function PublicHomePage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const showHeroVideo = useDesktopViewport()

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 48)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <div className="public-home">
      <header
        className={`public-home-top ${scrolled ? 'is-scrolled' : 'is-over-hero'}`}
      >
        <div className="gpt-brand">
          <img src={LOGO_URL} alt="" className="gpt-logo public-logo" />
          <p className="display-font gpt-title">{appConfig.appName}</p>
        </div>

        <nav className="gpt-nav public-nav public-nav-desktop" aria-label="Account">
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/chat" className="btn btn-secondary public-cta public-cta-header">
            Open assistant
          </Link>
          <Link
            to="/login"
            state={{ from: '/chat' }}
            className="btn btn-primary public-cta public-cta-header"
          >
            Sign in
          </Link>
        </nav>

        <button
          type="button"
          className={`public-menu-btn ${menuOpen ? 'open' : ''}`}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="public-mobile-nav"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </header>

      {menuOpen ? (
        <button
          type="button"
          className="public-menu-scrim"
          aria-label="Close menu"
          onClick={closeMenu}
        />
      ) : null}

      <nav
        id="public-mobile-nav"
        className={`public-mobile-nav ${menuOpen ? 'open' : ''}`}
        aria-label="Mobile"
        aria-hidden={!menuOpen}
      >
        <Link to="/terms" onClick={closeMenu}>
          Terms
        </Link>
        <Link to="/privacy" onClick={closeMenu}>
          Privacy
        </Link>
        <Link
          to="/chat"
          className="btn btn-secondary public-cta"
          onClick={closeMenu}
        >
          Open assistant
        </Link>
        <Link
          to="/login"
          state={{ from: '/chat' }}
          className="btn btn-primary public-cta"
          onClick={closeMenu}
        >
          Sign in
        </Link>
      </nav>

      <main>
        <section
          className={`public-hero ${showHeroVideo ? '' : 'is-quiet'}`}
          aria-label="Introduction"
        >
          {showHeroVideo ? (
            <div className="public-hero-media" aria-hidden>
              <video
                className="public-hero-video"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
              >
                <source src={HERO_VIDEO_URL} type="video/mp4" />
              </video>
              <div className="public-hero-veil" />
            </div>
          ) : null}

          <div className="public-hero-copy anim-fade-up">
            <p className="public-eyebrow">Lagos Revenue Platform</p>
            <h1 className="display-font">See what your agency collected, and where.</h1>
            <p className="public-lead">
              Ask a question in plain English and get answers scoped to your agency’s
              permissions — each one carrying the metric, reporting period, data source
              and freshness behind it.
            </p>
            <div className="legal-actions public-hero-ctas">
              <Link to="/chat" className="btn btn-primary public-cta public-cta-hero">
                Open the assistant
              </Link>
              <Link
                to="/login"
                state={{ from: '/chat' }}
                className="btn btn-secondary public-cta public-cta-hero"
              >
                Sign in
              </Link>
            </div>
            <ul className="public-hero-provenance" aria-label="Included with every answer">
              {PROVENANCE.map((item) => (
                <li key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="public-illustrate" aria-label="How answers are returned">
          <div className="public-illustrate-copy anim-fade-up">
            <p className="public-eyebrow">Inside the platform</p>
            <h2 className="display-font">Every answer arrives with its paperwork</h2>
            <p>
              Revenue moves from agency sources into scoped views. Measured totals stay
              labelled as measured, forecasts stay labelled as forecasts, and geography is
              limited to the areas your permissions cover.
            </p>
          </div>

          <figure className="public-illustrate-stage anim-fade-up">
            <div className="answer-preview">
              <div className="answer-preview-head">
                <span>Example answer</span>
                <strong>IGR.TOTAL.REVENUE</strong>
              </div>
              <div className="answer-preview-body">
                <span className="answer-preview-label">
                  Last 30 days · Lagos Island LGA
                </span>
                <p className="answer-figure">₦1,284,900,000</p>
                <span className="answer-preview-delta">
                  <span aria-hidden>▲</span> 4.2% on the previous 30 days
                </span>
              </div>
              <div className="answer-preview-bars" aria-hidden>
                {SAMPLE_BARS.map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
              <div className="answer-preview-axis" aria-hidden>
                <span>1 Nov</span>
                <span>30 Nov</span>
              </div>
              <dl className="answer-preview-meta">
                <div>
                  <dt>Source</dt>
                  <dd>LRP collections ledger</dd>
                </div>
                <div>
                  <dt>Freshness</dt>
                  <dd>05 Dec 2026, 06:00</dd>
                </div>
                <div>
                  <dt>Coverage</dt>
                  <dd>Agency scope · 4 LGAs</dd>
                </div>
              </dl>
            </div>
            <figcaption className="answer-preview-caption">
              Illustration only — not live agency data.
            </figcaption>
          </figure>
        </section>

        <section className="public-features" aria-label="Capabilities">
          {FEATURES.map((f, i) => (
            <article key={f.title} className="public-feature">
              <span className="public-feature-index">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h2 className="display-font">{f.title}</h2>
              <p>{f.body}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className="public-footer">
        <div className="public-footer-grid">
          <div className="public-footer-brand">
            <img src={LOGO_URL} alt="" className="public-footer-logo" />
            <div>
              <strong>{appConfig.appName}</strong>
              <p>Measured revenue answers for Lagos agencies.</p>
            </div>
          </div>

          <div>
            <h3>Product</h3>
            <ul>
              <li>
                <Link to="/chat">Assistant</Link>
              </li>
              <li>
                <Link to="/login" state={{ from: '/app' }}>
                  Full workspace
                </Link>
              </li>
              <li>
                <Link to="/register">Create account</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Legal</h3>
            <ul>
              <li>
                <Link to="/terms">Terms of use</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy policy</Link>
              </li>
              <li>
                <a href="mailto:support@lrp.example">Support</a>
              </li>
            </ul>
          </div>

          <div>
            <h3>Lagos</h3>
            <ul>
              <li>Agency-scoped access</li>
              <li>PAYE-aware onboarding</li>
              <li>WhatsApp-ready alerts</li>
            </ul>
          </div>
        </div>
        <div className="public-footer-bottom">
          <span>© {new Date().getFullYear()} Lagos Revenue Platform</span>
          <span className="public-footer-dot" aria-hidden>
            ·
          </span>
          <span>Built for clarity</span>
        </div>
      </footer>
    </div>
  )
}
