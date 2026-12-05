import { Link, Outlet } from 'react-router-dom'
import { PromoSlider } from '@/components/PromoSlider'
import { LOGO_URL } from '@/lib/brand'

export function AuthLayout() {
  return (
    <div className="auth-shell">
      <PromoSlider />
      <section className="auth-form-pane">
        <div className="auth-form-scroll">
          <div className="auth-form-top">
            <Link to="/" className="auth-home-link">
              ← Back home
            </Link>
            <div className="auth-mobile-brand">
              <img src={LOGO_URL} alt="LRP" className="auth-mobile-logo" />
            </div>
          </div>
          <Outlet />
          <p className="auth-legal">
            <Link to="/terms">Terms of use</Link>
            {' · '}
            <Link to="/privacy">Privacy policy</Link>
          </p>
        </div>
      </section>
    </div>
  )
}
