import { Eye, EyeOff, HandHeart, HeartPulse } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { AuthUnavailable } from '../components/layout/RequireAuth'
import { Button, ErrorState, Input, LoadingState } from '../components/ui/Controls'
import type { RegistrationProfile } from '../lib/database.types'
import { getSupabaseClient } from '../lib/supabase'
import { accountHome, useAuth } from '../services/AuthContext'
import type { Role } from '../services/model'

function authMessage(code?: string) {
  switch (code) {
    case 'invalid_credentials': return 'Email or password is incorrect.'
    case 'email_not_confirmed': return 'Confirm your email before signing in.'
    case 'email_address_invalid': return 'Enter an email address that can receive a confirmation link.'
    case 'email_address_not_authorized': return 'This project cannot send a confirmation email to that address.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return 'Too many attempts. Wait a moment before trying again.'
    case 'weak_password': return 'Choose a stronger password and try again.'
    case 'user_already_exists': return 'This email already has an account. Sign in to continue.'
    default: return 'LifeDrop could not complete your request. Try again.'
  }
}

export function AuthPage({ register = false }: { register?: boolean }) {
  const [query] = useSearchParams()
  const { hash } = useLocation()
  const [role, setRole] = useState<Role>(query.get('role') === 'requester' ? 'requester' : 'donor')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const { state } = useAuth()
  const linkError = query.has('error') || new URLSearchParams(hash.slice(1)).has('error')
  const notice = linkError
    ? 'This confirmation link has expired or is invalid. Sign in or request a new email.'
    : state.status === 'signed-out' ? state.notice : ''

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setConfirmation('')
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    const name = String(form.get('name') ?? '').trim()
    if (register && (!name || password !== form.get('confirm'))) {
      setError(!name ? 'Enter your full name.' : 'The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const { auth } = getSupabaseClient()
      const profile: RegistrationProfile = { full_name: name, role }
      const result = register
        ? await auth.signUp({ email, password, options: {
          data: profile,
          emailRedirectTo: new URL('/login', window.location.origin).href,
        } })
        : await auth.signInWithPassword({ email, password })
      if (result.error) {
        setError(authMessage(result.error.code))
        return
      }
      if (register && !result.data.session) {
        setConfirmation('Check your inbox for a confirmation link. After confirming your email, return to LifeDrop to sign in.')
      }
    } catch {
      setError('Could not reach LifeDrop. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  if (state.status === 'signed-in') return <Navigate to={accountHome(state.session)} replace />
  if (state.status === 'error') return <AuthUnavailable message={state.message} />

  return <div className="page-shell auth-wrap">
    <div className="auth-art">
      <img src="/images/community-donor.jpg" alt="Volunteer at a community blood drive" />
      <div><HandHeart size={28} aria-hidden="true" /><p>Every drop carries hope.</p></div>
    </div>
    <section className="auth-panel">
      <h1>{register ? 'Join LifeDrop' : 'Welcome back'}</h1>
      <p className="mt-3">{register ? 'Choose how you’d like to take part.' : 'Sign in to your LifeDrop workspace.'}</p>
      {notice && <div className="mt-4"><ErrorState>{notice}</ErrorState></div>}
      {confirmation && <p role="status" className="demo-note mt-4">{confirmation}</p>}
      <form className="form-stack mt-5" onSubmit={submit}>
        {register && <fieldset>
          <legend className="field mb-2">Account role</legend>
          <div className="role-picker">
            {(['donor', 'requester'] as const).map((option) => <label key={option}>
              <input type="radio" name="role" checked={option === role} onChange={() => setRole(option)} />
              {option === 'donor' ? <HandHeart size={18} aria-hidden="true" /> : <HeartPulse size={18} aria-hidden="true" />}
              {option === 'donor' ? 'I want to donate blood' : 'I need to request blood'}
            </label>)}
          </div>
        </fieldset>}
        {register && <Input label="Full name" name="name" autoComplete="name" required maxLength={100} />}
        <Input label="Email" name="email" type="email" autoComplete="email" required />
        <div className="password-row">
          <Input label="Password" name="password" type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : undefined} />
          <button type="button" className="icon-button password-button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {register && <Input label="Confirm password" name="confirm" type={visible ? 'text' : 'password'} autoComplete="new-password" required minLength={8} />}
        {error && <ErrorState>{error}</ErrorState>}
        {(busy || state.status === 'loading') && <LoadingState>{busy ? 'Connecting to LifeDrop…' : 'Checking your session…'}</LoadingState>}
        <Button type="submit" disabled={busy || state.status === 'loading'}>{register ? 'Create account' : 'Sign in'}</Button>
      </form>
      <p className="mt-5 text-sm">{register ? 'Already have an account? ' : 'New to LifeDrop? '}
        <Link className="text-link" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Join LifeDrop'}</Link>
      </p>
    </section>
  </div>
}
