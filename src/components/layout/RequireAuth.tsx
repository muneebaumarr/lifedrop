import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { accountHome, useAuth } from '../../services/AuthContext'
import type { Role } from '../../services/model'
import { Button, ErrorState, LoadingState } from '../ui/Controls'

export function AuthUnavailable({ message }: { message: string }) {
  const { retry, signOut } = useAuth()
  const [logoutError, setLogoutError] = useState(false)
  return <section className="page-shell section-space">
    <ErrorState>{message}</ErrorState>
    {logoutError && <ErrorState>Could not sign out. Reload and try again.</ErrorState>}
    <div className="mt-4 flex gap-3">
      <Button onClick={retry}>Try again</Button>
      <Button tone="secondary" onClick={() => void signOut().catch(() => setLogoutError(true))}>Sign out</Button>
    </div>
  </section>
}

export function RequireAuth({ role }: { role?: Role }) {
  const { state } = useAuth()
  const location = useLocation()
  if (state.status === 'loading') return <LoadingState>Checking your session…</LoadingState>
  if (state.status === 'error') return <AuthUnavailable message={state.message} />
  if (state.status === 'signed-out') return <Navigate to="/" replace />
  if (role && role !== state.session.role) return <Navigate to={accountHome(state.session)} replace />
  if (!state.session.guest && state.session.role === 'donor' && (!state.profile.group || !state.profile.city) && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }
  return <Outlet />
}
