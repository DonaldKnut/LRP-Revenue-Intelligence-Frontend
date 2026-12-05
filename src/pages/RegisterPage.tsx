import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { lrpApi } from '@/api/lrpApi'
import { Button } from '@/components/ui'
import { IconField, IconTextInput } from '@/components/IconField'
import {
  LockIcon,
  MailIcon,
  PhoneIcon,
  UserIcon,
} from '@/components/icons'
import { LOGO_URL } from '@/lib/brand'
import { registerSchema, zodFieldErrors } from '@/lib/validation'
import { errorMessage } from '@/toast/errorMessage'
import { useToast } from '@/toast/ToastContext'

export function RegisterPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('+234')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const parsed = registerSchema.safeParse({
      firstName,
      lastName,
      email,
      phone,
      password,
    })
    if (!parsed.success) {
      setFieldErrors(zodFieldErrors(parsed.error))
      toast.warning('Check the highlighted fields and try again.')
      return
    }
    setFieldErrors({})
    setBusy(true)
    try {
      const data = parsed.data
      await lrpApi.register({
        phone: data.phone,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email || undefined,
        agencyId: appConfig.defaultAgencyId,
        password: data.password,
      })
      toast.success('Account created. Enter the verification code sent to your phone.', 'Almost there')
      navigate('/verify', { state: { phone: data.phone } })
    } catch (err) {
      toast.error(errorMessage(err, 'Registration failed'), 'Create account')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-card">
      <img src={LOGO_URL} alt="" className="auth-card-logo" />
      <p className="display-font auth-eyebrow">{appConfig.appName}</p>
      <h1 className="display-font">Create your access</h1>
      <p className="subtext">
        After phone verification the server issues your LRP PAYE Profile ID —
        never generated in the browser, and not an official tax ID.
      </p>
      <form className="stack" onSubmit={(e) => void onSubmit(e)} noValidate>
        <div className="grid-2">
          <IconField id="reg-first" label="First name" error={fieldErrors.firstName} icon={<UserIcon />}>
            <IconTextInput id="reg-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </IconField>
          <IconField id="reg-last" label="Last name" error={fieldErrors.lastName} icon={<UserIcon />}>
            <IconTextInput id="reg-last" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </IconField>
        </div>
        <IconField id="reg-email" label="Email (optional)" error={fieldErrors.email} icon={<MailIcon />}>
          <IconTextInput id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </IconField>
        <div className="grid-2">
          <IconField id="reg-phone" label="Phone number" error={fieldErrors.phone} icon={<PhoneIcon />}>
            <IconTextInput id="reg-phone" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </IconField>
          <IconField id="reg-password" label="Password" error={fieldErrors.password} icon={<LockIcon />}>
            <IconTextInput id="reg-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </IconField>
        </div>

        <p className="auth-note">
          By creating an account you agree to our{' '}
          <Link to="/terms">Terms of use</Link> and{' '}
          <Link to="/privacy">Privacy policy</Link>. Use a phone with country code
          (e.g. +234…). Password needs at least 10 characters with letters and numbers.
        </p>

        <Button type="submit" className="btn-glow" disabled={busy}>
          {busy ? 'Creating…' : 'Continue to verification'}
        </Button>
      </form>
      <p className="subtext">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </div>
  )
}
