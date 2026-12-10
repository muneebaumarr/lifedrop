import type { BloodGroup, Role } from '../services/model'

type RequestStatus = 'open' | 'fulfilled' | 'cancelled'
type ResponseStatus = 'volunteered' | 'withdrawn'
type Urgency = 'standard' | 'urgent' | 'critical'

type Timestamps = { created_at: string; updated_at: string }
type Profile = Timestamps & {
  id: string
  full_name: string
  role: Role
  blood_group: BloodGroup | null
  city: string
  is_available: boolean
  contact_info: string | null
  share_contact: boolean
}
type RequestFields = {
  blood_group: BloodGroup
  units_required: number
  hospital_name: string
  city: string
  urgency: Urgency
  required_by: string
  description: string | null
}
type Request = Timestamps & RequestFields & {
  id: string
  requester_id: string
  status: RequestStatus
}
type Response = Timestamps & {
  id: string
  request_id: string
  donor_id: string
  status: ResponseStatus
}

export type RegistrationProfile = { full_name: string; role: Role }

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: never
        Update: Partial<Omit<Profile, keyof Timestamps | 'id' | 'role'>>
        Relationships: []
      }
      blood_requests: {
        Row: Request
        Insert: Omit<RequestFields, 'description'> & { requester_id: string; description?: string | null }
        Update: Partial<RequestFields & { status: RequestStatus }>
        Relationships: [
          { foreignKeyName: 'blood_requests_requester_id_fkey'; columns: ['requester_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ]
      }
      donor_responses: {
        Row: Response
        Insert: Pick<Response, 'request_id' | 'donor_id'> & { status?: 'volunteered' }
        Update: { status: ResponseStatus }
        Relationships: [
          { foreignKeyName: 'donor_responses_request_id_fkey'; columns: ['request_id']; isOneToOne: false; referencedRelation: 'blood_requests'; referencedColumns: ['id'] },
          { foreignKeyName: 'donor_responses_donor_id_fkey'; columns: ['donor_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ]
      }
    }
    Views: Record<never, never>
    Functions: {
      request_volunteers: {
        Args: { target_request_id: string }
        Returns: { donor_id: string; full_name: string; blood_group: BloodGroup | null; city: string; contact_info: string | null; responded_at: string }[]
      }
      request_volunteer_counts: {
        Args: { target_request_ids: string[] }
        Returns: { request_id: string; volunteer_count: number }[]
      }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}
