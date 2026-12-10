import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { getSupabaseClient, requestBoardChannel } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { demoService } from './demo'
import { localDemo } from './demoMode'
import type { Session } from './model'
import { createRequest, loadVolunteers, loadWorkspace, setRequestStatus, setResponse, type RequestWorkspace } from './requests'

const empty: RequestWorkspace = { requests: [], responses: [], counts: {} }

type WorkspaceValue = {
  workspace: RequestWorkspace
  loading: boolean
  error: string
  liveError: boolean
  revision: number
  refresh(): void
  service: {
    createRequest: typeof createRequest
    setRequestStatus: typeof setRequestStatus
    setResponse: typeof setResponse
    loadVolunteers: typeof loadVolunteers
  }
}
const WorkspaceContext = createContext<WorkspaceValue | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { state } = useAuth()
  if (state.status !== 'signed-in') return children
  if (localDemo) return <LocalWorkspace key={state.session.id}>{children}</LocalWorkspace>
  return <SignedInWorkspace key={state.session.id} session={state.session}>{children}</SignedInWorkspace>
}

function LocalWorkspace({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState(demoService.read)
  const [revision, setRevision] = useState(0)
  const refresh = () => {
    setSnapshot(demoService.read())
    setRevision((value) => value + 1)
  }
  const counts: RequestWorkspace['counts'] = {}
  for (const response of snapshot.responses) {
    if (response.status === 'Volunteered') counts[response.requestId] = (counts[response.requestId] ?? 0) + 1
  }
  const service: WorkspaceValue['service'] = {
    async createRequest(...args) { demoService.createRequest(...args); refresh() },
    async setRequestStatus(...args) { demoService.setRequestStatus(...args); refresh() },
    async setResponse(...args) { demoService.setResponse(...args); refresh() },
    async loadVolunteers(requestId) {
      const current = demoService.read()
      if (!current.requests.some((item) => item.id === requestId && item.owner === current.session?.id)) return []
      return current.responses.filter((item) => item.requestId === requestId && item.status === 'Volunteered').map((item) => ({
        donor_id: item.donor,
        full_name: current.profiles[item.donor]?.name ?? 'Demo volunteer',
        blood_group: null, city: '', contact_info: null, responded_at: item.created,
      }))
    },
  }
  return <WorkspaceContext.Provider value={{
    workspace: { requests: snapshot.requests, responses: snapshot.responses, counts },
    loading: false, error: '', liveError: false, revision, refresh, service,
  }}>{children}</WorkspaceContext.Provider>
}

function SignedInWorkspace({ session, children }: { session: Session; children: ReactNode }) {
  const { id, role } = session
  const [workspace, setWorkspace] = useState(empty)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [liveError, setLiveError] = useState(false)
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((value) => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    void loadWorkspace({ id, role }, controller.signal).then((data) => {
      if (controller.signal.aborted) return
      setWorkspace(data)
      setError('')
      setLoaded(true)
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return
      setError(failure instanceof Error ? failure.message : 'Could not load blood requests.')
      setLoaded(true)
    })
    return () => controller.abort()
  }, [id, role, revision])

  useEffect(() => {
    const client = getSupabaseClient()
    // Defer opening channels so React's development effect probe leaves no duplicate subscriptions.
    let stop = () => {}
    const start = window.setTimeout(() => {
      const failed = new Set<string>()
      const statusChanged = (name: string, status: string) => {
        if (status === 'SUBSCRIBED') {
          failed.delete(name)
          refresh()
        } else {
          failed.add(name)
        }
        setLiveError(failed.size > 0)
      }
      const changes = client.channel('lifedrop:changes:' + id)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'blood_requests' }, refresh)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'blood_requests' }, refresh)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donor_responses' }, refresh)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'donor_responses' }, refresh)
        .subscribe((status) => statusChanged('changes', status))
      // Broadly visible open rows may cease to satisfy SELECT RLS on closure.
      const board = client.channel(requestBoardChannel.topic, { config: { private: true } })
        .on('broadcast', { event: requestBoardChannel.event }, refresh)
        .subscribe((status) => statusChanged('board', status))
      window.addEventListener('focus', refresh)
      stop = () => {
        window.removeEventListener('focus', refresh)
        void client.removeChannel(changes)
        void client.removeChannel(board)
      }
    }, 0)
    return () => {
      window.clearTimeout(start)
      stop()
    }
  }, [id, refresh])

  const service = {
    loadVolunteers,
    async createRequest(...args: Parameters<typeof createRequest>) {
      await createRequest(...args)
      refresh()
    },
    async setRequestStatus(...args: Parameters<typeof setRequestStatus>) {
      try { await setRequestStatus(...args) } finally { refresh() }
    },
    async setResponse(...args: Parameters<typeof setResponse>) {
      try { await setResponse(...args) } finally { refresh() }
    },
  }

  return <WorkspaceContext.Provider value={{ workspace, service, refresh, revision, liveError, error, loading: !loaded }}>
    {children}
  </WorkspaceContext.Provider>
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('WorkspaceProvider is missing.')
  return context
}
