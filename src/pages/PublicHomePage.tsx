import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { HERO_VIDEO_URL, LOGO_URL } from '@/lib/brand'

const FEATURES = [
  {
    title: 'Approved metrics only',
    body: 'Every answer cites metric, period, source, and freshness — never invented in the browser.',
  },
  {
    title: 'Geographic clarity',
    body: 'Explore LGAs and wards you are cleared to see, with aggregation thresholds respected.',
  },
  {
    title: 'Forecasts, labeled',
    body: 'Projections and anomaly signals stay clearly marked so decisions stay grounded.',
  },
]

export function PublicHomePage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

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
            className="btn btn-primary public-cta public-cta-header public-cta-pulse"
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
        <section className="public-hero" aria-label="Introduction">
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

          <div className="public-hero-copy anim-fade-up">
            <p className="public-eyebrow">Lagos Revenue Platform</p>
            <h1 className="display-font">Revenue intelligence, elegantly clear</h1>
            <p className="public-lead">
              Ask approved questions, explore geography you are cleared to see, and keep forecasts
              labeled as projections — built for Lagos agencies.
            </p>
            <div className="legal-actions public-hero-ctas">
              <Link to="/chat" className="btn btn-glow public-cta public-cta-hero public-cta-pulse">
                <span>Try the assistant</span>
                <span className="public-cta-arrow" aria-hidden>
                  →
                </span>
              </Link>
              <Link
                to="/login"
                state={{ from: '/chat' }}
                className="btn btn-secondary public-cta public-cta-hero"
              >
                Sign in to continue
              </Link>
            </div>
          </div>
        </section>

        <section className="public-illustrate" aria-label="How it works">
          <div className="public-illustrate-copy anim-fade-up">
            <p className="public-eyebrow">Inside the platform</p>
            <h2 className="display-font">From Lagos collections to clear answers</h2>
            <p>
              Watch revenue signals move from agency sources into scoped views — measured facts
              stay labeled, forecasts stay projections, and geography respects your clearance.
            </p>
          </div>

          <div className="public-illustrate-stage anim-fade-up" aria-hidden>
            <div className="illus-orbit">
              <span className="illus-node n1">Agency</span>
              <span className="illus-node n2">LGA</span>
              <span className="illus-node n3">Ward</span>
              <span className="illus-node n4">Freshness</span>
            </div>
            <div className="illus-core">
              <img src={LOGO_URL} alt="" />
              <strong>LRP Insight</strong>
              <em>Approved catalog only</em>
            </div>
            <div className="illus-beams">
              <i />
              <i />
              <i />
            </div>
            <div className="illus-card-stack">
              <div className="illus-sheet s1">
                <span>Total revenue</span>
                <b>Measured</b>
              </div>
              <div className="illus-sheet s2">
                <span>By geography</span>
                <b>Scoped</b>
              </div>
              <div className="illus-sheet s3">
                <span>Next-month outlook</span>
                <b>Forecast</b>
              </div>
            </div>
          </div>
        </section>

        <section className="public-features" aria-label="Capabilities">
          {FEATURES.map((f, i) => (
            <article
              key={f.title}
              className="public-feature anim-fade-up"
              style={{ animationDelay: `${0.08 * (i + 1)}s` }}
            >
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
