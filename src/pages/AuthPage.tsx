import { Eye, EyeOff, HandHeart, HeartPulse } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button, ErrorState, Input, LoadingState } from '../components/ui/Controls'
import type { Role } from '../services/model'
import { useWorkspace } from '../services/WorkspaceContext'

export function AuthPage({ register = false }: { register?: boolean }) {
  const [query] = useSearchParams()
  const [role, setRole] = useState<Role>(query.get('role') === 'requester' ? 'requester' : 'donor')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { service, refresh } = useWorkspace()
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password'))
    const name = String(form.get('name') ?? '').trim()
    if (register && (!name || password !== form.get('confirm'))) {
      setError(!name ? 'Enter your full name.' : 'The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 250))
      service.signIn(role, String(form.get('email')), name)
      refresh()
      navigate(register && role === 'donor' ? '/onboarding' : '/' + role + '/dashboard')
    } catch {
      setError('The preview could not start. Try again.')
      setBusy(false)
    }
  }

  function tryDemo() {
    service.signIn(role)
    refresh()
    navigate('/' + role + '/dashboard')
  }

  return <div className="page-shell auth-wrap">
    <div className="auth-art">
      <img src="/images/community-donor.jpg" alt="Volunteer at a community blood drive" />
      <div><HandHeart size={28} aria-hidden="true" /><p>Every drop carries hope.</p></div>
    </div>
    <section className="auth-panel">
      <h1>{register ? 'Join LifeDrop' : 'Welcome back'}</h1>
      <p className="mt-3">{register ? 'Choose how you’d like to take part.' : 'Sign in to your LifeDrop workspace.'}</p>
      <p className="demo-note mt-5">Frontend preview. Use a fictional email and sample password.</p>
      <form className="form-stack mt-5" onSubmit={submit}>
        <fieldset>
          <legend className="field mb-2">Account role</legend>
          <div className="role-picker">
            {(['donor', 'requester'] as const).map((option) => <label key={option}>
              <input type="radio" name="role" checked={option === role} onChange={() => setRole(option)} />
              {option === 'donor' ? <HandHeart size={18} aria-hidden="true" /> : <HeartPulse size={18} aria-hidden="true" />}
              {option === 'donor' ? 'I want to donate blood' : 'I need to request blood'}
            </label>)}
          </div>
        </fieldset>
        {register && <Input label="Full name" name="name" autoComplete="name" required maxLength={100} />}
        <Input label="Email" name="email" type="email" autoComplete="email" required />
        <div className="password-row">
          <Input label="Password" name="password" type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required minLength={8} />
          <button type="button" className="icon-button password-button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {register && <Input label="Confirm password" name="confirm" type={visible ? 'text' : 'password'} autoComplete="new-password" required minLength={8} />}
        {error && <ErrorState>{error}</ErrorState>}
        {busy && <LoadingState>Opening your preview…</LoadingState>}
        <Button type="submit" disabled={busy}>{register ? 'Create preview profile' : 'Sign in to preview'}</Button>
        {!register && <Button tone="secondary" onClick={tryDemo} disabled={busy}>Try the {role} demo</Button>}
      </form>
      <p className="mt-5 text-sm">{register ? 'Already have a profile? ' : 'New to LifeDrop? '}
        <Link className="text-link" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Join LifeDrop'}</Link>
      </p>
    </section>
  </div>
}
