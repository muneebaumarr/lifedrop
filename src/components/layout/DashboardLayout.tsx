import { ClipboardList, LayoutDashboard, LogOut, Menu, Plus, UserRound, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../services/AuthContext'
import { Button, ErrorState, LoadingState } from '../ui/Controls'
import { demoNotice, localDemo } from '../../services/demoMode'
import { useWorkspace } from '../../services/WorkspaceContext'
import type { Role } from '../../services/model'
import { Brand } from './PublicLayout'

export function Sidebar({ role, close }: { role: Role; close(): void }) {
  const { signOut } = useAuth()
  const [logoutError, setLogoutError] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const navigate = useNavigate()
  const links = [
    { to: '/' + role + '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/requests', label: 'Blood requests', icon: ClipboardList },
    role === 'donor' ? { to: '/donor/responses', label: 'My responses', icon: ClipboardList } : { to: '/requests/new', label: 'Create request', icon: Plus },
    { to: '/profile', label: 'My profile', icon: UserRound },
  ]

  return <nav className="sidebar-links" aria-label="Workspace navigation">
    {links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end onClick={close}><Icon size={19} aria-hidden="true" />{label}</NavLink>)}
    <button type="button" disabled={signingOut} onClick={async () => {
      setSigningOut(true)
      setLogoutError(false)
      try { await signOut(); close(); navigate('/', { replace: true }) }
      catch { setLogoutError(true); setSigningOut(false) }
    }}><LogOut size={19} aria-hidden="true" />{signingOut ? 'Signing out…' : 'Logout'}</button>
    {logoutError && <ErrorState>Could not sign out. Try again.</ErrorState>}
  </nav>
}

export function DashboardLayout() {
  const { state } = useAuth()
  const { loading, error, liveError, refresh } = useWorkspace()
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const sidebar = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    if (open) sidebar.current?.querySelector<HTMLAnchorElement>('nav a')?.focus()
  }, [open])

  if (state.status !== 'signed-in') return null
  const { session, profile } = state
  const { role } = session
  const name = profile.name

  return <div className="workspace">
    <a href="#main" className="skip-link">Skip to content</a>
    <aside id="workspace-sidebar" ref={sidebar} className={`workspace-sidebar ${open ? 'sidebar-open' : ''}`}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          setOpen(false)
          menuButton.current?.focus()
        }
      }}>
      <div className="sidebar-brand"><Brand /></div>
      <Sidebar role={role} close={() => setOpen(false)} />
    </aside>
    <div className="min-w-0">
      <header className="workspace-top">
        <div className="flex flex-wrap items-center gap-3">
          <button ref={menuButton} type="button" className="icon-button workspace-menu" onClick={() => setOpen(!open)} aria-controls="workspace-sidebar" aria-expanded={open} aria-label={open ? 'Close workspace menu' : 'Open workspace menu'}>
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
          <span className="font-bold text-heading">{role === 'donor' ? 'Donor workspace' : 'Requester workspace'}</span>
        </div>
        <div className="workspace-user"><span className="avatar" aria-hidden="true">{name.trim().slice(0, 1).toUpperCase()}</span><span>{name}</span></div>
      </header>
      <main id="main" tabIndex={-1} className="workspace-content">
        {localDemo && <div className="demo-note">{demoNotice}</div>}
        {liveError && <div className="demo-note" role="status">
          Live updates are reconnecting. <Button tone="secondary" onClick={refresh}>Refresh data</Button>
        </div>}
        {loading ? <LoadingState>Loading blood requests…</LoadingState> : <>
          {error && <div className="my-4 space-y-2"><ErrorState>{error}</ErrorState><Button tone="secondary" onClick={refresh}>Retry</Button></div>}
          <Outlet key={session.id} context={{ session, profile }} />
        </>}
      </main>
    </div>
  </div>
}
