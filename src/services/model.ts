export const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const
export const urgencies = ['Standard', 'Urgent', 'Critical'] as const
export type BloodGroup = typeof bloodGroups[number]
export type Urgency = typeof urgencies[number]
export type Role = 'donor' | 'requester'
export type RequestStatus = 'Open' | 'Fulfilled' | 'Cancelled'

export interface Profile {
  name: string
  group: BloodGroup | ''
  city: string
  available: boolean
  contact: string
  shareContact: boolean
}

export interface RequestInput {
  group: BloodGroup
  units: number
  hospital: string
  city: string
  urgency: Urgency
  deadline: string
  description: string
}

export interface BloodRequest extends RequestInput {
  id: string
  owner: string
  status: RequestStatus
  created: string
}

export interface Response {
  requestId: string
  donor: string
  created: string
  status: 'Volunteered' | 'Withdrawn'
}

export interface Session {
  id: string
  role: Role
  guest?: boolean
}

export interface Workspace {
  requests: BloodRequest[]
  responses: Response[]
  profiles: Record<string, Profile>
  session: Session | null
}

export interface LifeDropService {
  read(): Workspace
  signIn(role: Role, email?: string, name?: string): Session
  signOut(): void
  updateProfile(session: Session, profile: Profile): void
  createRequest(session: Session, input: RequestInput): void
  setRequestStatus(session: Session, id: string, status: 'Fulfilled' | 'Cancelled'): void
  setResponse(session: Session, id: string, status: Response['status']): void
}

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
