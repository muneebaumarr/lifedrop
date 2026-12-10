import { createFixtures, demoIds, emptyProfile } from './fixtures'
import type { LifeDropService, Session, Workspace } from './model'

const key = 'lifedrop-frontend-demo-v1'
let workspace = createFixtures()
try {
  const saved = localStorage.getItem(key)
  if (saved) workspace = JSON.parse(saved) as Workspace
} catch {
  // The preview can also run with in-memory state.
}

function save(next: Workspace) {
  workspace = next
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    // Keep the current preview usable when browser storage is unavailable.
  }
}

export const demoService: LifeDropService = {
  read: () => workspace,
  signIn(role, email, name) {
    const id = email ? role + ':' + email.trim().toLowerCase() : demoIds[role]
    const session = { role, id, guest: true }
    const profile = workspace.profiles[id] ?? { ...emptyProfile, name: name || 'Demo user' }
    save({ ...workspace, session, profiles: { ...workspace.profiles, [id]: profile } })
    return session
  },
  signOut() {
    save({ ...workspace, session: null })
  },
  updateProfile(session, profile) {
    save({ ...workspace, profiles: { ...workspace.profiles, [session.id]: profile } })
  },
  createRequest(session, input) {
    if (session.role !== 'requester') throw new Error('Use a requester profile to create a request.')
    const request = { ...input, id: crypto.randomUUID(), owner: session.id, status: 'Open' as const, created: new Date().toISOString() }
    save({ ...workspace, requests: [request, ...workspace.requests] })
  },
  setRequestStatus(session, id, status) {
    const request = workspace.requests.find((item) => item.id === id)
    if (session.role !== 'requester' || request?.owner !== session.id || request.status !== 'Open') {
      throw new Error('Only the requester can close an open request.')
    }
    save({ ...workspace, requests: workspace.requests.map((item) => item.id === id ? { ...item, status } : item) })
  },
  setResponse(session, id, status) {
    const request = workspace.requests.find((item) => item.id === id)
    const existing = workspace.responses.find((item) => item.requestId === id && item.donor === session.id)
    if (session.role !== 'donor' || !request || (status === 'Volunteered' && request.status !== 'Open') ||
        (status === 'Withdrawn' && existing?.status !== 'Volunteered')) {
      throw new Error('This response cannot be changed.')
    }
    if (existing?.status === status) return
    const response = { requestId: id, donor: session.id, status, created: status === 'Volunteered' ? new Date().toISOString() : existing!.created }
    save({ ...workspace, responses: [...workspace.responses.filter((item) => item !== existing), response] })
  },
}

export function previewSession(role: Session['role'], session: Session | null): Session {
  return session?.role === role ? session : { role, id: demoIds[role] }
}
