import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session as SupabaseSession } from '@supabase/supabase-js'
import { getSupabaseClient } from '../lib/supabase'
import { demoService } from './demo'
import { localDemo } from './demoMode'
import type { Profile, Role, Session } from './model'

type Account = { session: Session; profile: Profile }
type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out'; notice?: string }
  | { status: 'error'; message: string }
  | ({ status: 'signed-in' } & Account)

type AuthContextValue = {
  state: AuthState
  retry(): void
  continueAs(role: Role): Promise<void>
  signOut(): Promise<void>
  updateProfile(fields: Partial<Profile>): Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)
const sessionMarker = 'lifedrop-had-session'

export function accountHome(session: Session) {
  return '/' + session.role + '/dashboard'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return localDemo ? <DemoAuthProvider>{children}</DemoAuthProvider> : <HostedAuthProvider>{children}</HostedAuthProvider>
}

function DemoAuthProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState(demoService.read)
  const { session } = workspace
  const state: AuthState = session ? { status: 'signed-in', session, profile: workspace.profiles[session.id] } : { status: 'signed-out' }
  return <AuthContext.Provider value={{
    state,
    retry: () => setWorkspace(demoService.read()),
    async continueAs(role) { demoService.signIn(role); setWorkspace(demoService.read()) },
    async signOut() { demoService.signOut(); setWorkspace(demoService.read()) },
    async updateProfile(fields) {
      if (!session) throw new Error('Start a demo session first.')
      demoService.updateProfile(session, { ...workspace.profiles[session.id], ...fields })
      setWorkspace(demoService.read())
    },
  }}>{children}</AuthContext.Provider>
}

function HostedAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SupabaseSession | null | undefined>()
  const [account, setAccount] = useState<Account>()
  const [profileError, setProfileError] = useState<{ id: string; message: string }>()
  const [startupError, setStartupError] = useState('')
  const [notice, setNotice] = useState(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const search = new URLSearchParams(window.location.search)
    return hash.has('error') || search.has('error')
      ? 'This confirmation link has expired or is invalid. Sign in or request a new email.'
      : ''
  })
  const [attempt, setAttempt] = useState(0)
  const explicitLogout = useRef(false)
  const currentUser = useRef<string | undefined>(undefined)
  const userId = session?.user.id

  useEffect(() => {
    try {
      const client = getSupabaseClient()
      const { data: { subscription } } = client.auth.onAuthStateChange((event, next) => {
        currentUser.current = next?.user.id
        if (!next) {
          setAccount(undefined)
          setProfileError(undefined)
        }
        try {
          if (next) {
            sessionStorage.setItem(sessionMarker, '1')
            setNotice('')
          } else if (event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') {
            if (sessionStorage.getItem(sessionMarker) && !explicitLogout.current) {
              setNotice('Your session has expired. Sign in again to continue.')
            }
            sessionStorage.removeItem(sessionMarker)
          }
        } catch {
          // Session restoration is still handled by Supabase when browser storage is limited.
        }
        setSession(next)
      })
      return () => subscription.unsubscribe()
    } catch {
      setStartupError('LifeDrop could not connect to authentication. Check the Supabase configuration and reload.')
    }
  }, [])

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    void (async () => {
      try {
        const { data, error } = await getSupabaseClient().from('profiles')
          .select('id,role,full_name,blood_group,city,is_available,contact_info,share_contact')
          .eq('id', userId).abortSignal(controller.signal).maybeSingle()
        if (controller.signal.aborted) return
        if (error || !data) {
          setProfileError({ id: userId, message: 'Your profile could not be loaded. Try again or sign out.' })
          return
        }
        setAccount({
          session: { id: data.id, role: data.role, guest: session?.user.is_anonymous === true },
          profile: {
            name: data.full_name, city: data.city, group: data.blood_group ?? '',
            available: data.is_available, contact: data.contact_info ?? '', shareContact: data.share_contact,
          },
        })
      } catch {
        if (!controller.signal.aborted) setProfileError({ id: userId, message: 'Connection lost while loading your profile. Try again.' })
      }
    })()
    return () => controller.abort()
  }, [userId, session?.user.is_anonymous, attempt])

  async function signOut() {
    explicitLogout.current = true
    setNotice('')
    try {
      const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' })
      if (error) throw error
      setAccount(undefined)
      setProfileError(undefined)
    } finally {
      explicitLogout.current = false
    }
  }

  async function updateProfile(fields: Partial<Profile>) {
    if (!userId || account?.session.id !== userId) throw new Error('Sign in to update your profile.')
    const { data, error } = await getSupabaseClient().from('profiles').update({
      full_name: fields.name,
      blood_group: fields.group === '' ? null : fields.group,
      city: fields.city,
      is_available: fields.available,
      contact_info: fields.contact === '' ? null : fields.contact,
      share_contact: fields.shareContact,
    }).eq('id', userId).select('full_name,blood_group,city,is_available,contact_info,share_contact').single()
    if (error || !data) throw new Error('Your profile could not be saved. Try again.')
    if (currentUser.current !== userId) return
    setAccount({ session: account.session, profile: {
      name: data.full_name, group: data.blood_group ?? '', city: data.city,
      available: data.is_available, contact: data.contact_info ?? '', shareContact: data.share_contact,
    } })
  }

  let state: AuthState
  if (startupError) state = { status: 'error', message: startupError }
  else if (session === null) state = { status: 'signed-out', notice }
  else if (profileError && profileError.id === userId) state = { status: 'error', message: profileError.message }
  else if (account && account.session.id === userId) state = { status: 'signed-in', ...account }
  else state = { status: 'loading' }

  return <AuthContext.Provider value={{
    state, signOut, updateProfile,
    async continueAs(role) {
      const { error } = await getSupabaseClient().auth.signInAnonymously({ options: {
        data: { role, full_name: role === 'donor' ? 'Guest Donor' : 'Guest Requester' },
      } })
      if (error) throw new Error(error.code === 'anonymous_provider_disabled'
        ? 'Hosted guest access is unavailable.' : 'Could not start a guest session. Try again.')
    },
    retry: () => {
      if (startupError) { window.location.reload(); return }
      setProfileError(undefined)
      setAttempt((count) => count + 1)
    },
  }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('AuthProvider is missing.')
  return context
}
