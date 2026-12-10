import type { Database } from '../lib/database.types'
import { getSupabaseClient } from '../lib/supabase'
import type { BloodRequest, RequestInput, Response, Session } from './model'

type RequestRow = Database['public']['Tables']['blood_requests']['Row']
type ResponseRow = Database['public']['Tables']['donor_responses']['Row']
const responseStatuses = { volunteered: 'Volunteered', withdrawn: 'Withdrawn' } as const
const requestStatuses = { open: 'Open', fulfilled: 'Fulfilled', cancelled: 'Cancelled' } as const
const urgencyLabels = { standard: 'Standard', urgent: 'Urgent', critical: 'Critical' } as const
const urgencyValues = { Standard: 'standard', Urgent: 'urgent', Critical: 'critical' } as const

export interface RequestWorkspace {
  requests: BloodRequest[]
  responses: Response[]
  counts: Record<string, number>
}

function fromRequest(row: RequestRow): BloodRequest {
  return {
    id: row.id, owner: row.requester_id, group: row.blood_group, units: row.units_required,
    hospital: row.hospital_name, city: row.city, urgency: urgencyLabels[row.urgency],
    deadline: row.required_by, description: row.description ?? '', status: requestStatuses[row.status],
    created: row.created_at,
  }
}

async function allRows<T>(load: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = []
  const pageSize = 250
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await load(start, start + pageSize - 1)
    if (error || !data) throw new Error('Could not load blood requests and volunteer responses.')
    rows.push(...data)
    if (data.length < pageSize) return rows
  }
}

export async function loadWorkspace(session: Session, signal: AbortSignal): Promise<RequestWorkspace> {
  const client = getSupabaseClient()
  const [requests, responses] = await Promise.all([
    allRows<RequestRow>((from, to) => client.from('blood_requests').select('*')
      .order('created_at', { ascending: false }).order('id').range(from, to).abortSignal(signal)),
    allRows<ResponseRow>((from, to) => {
      const query = client.from('donor_responses').select('*')
      if (session.role === 'donor') query.eq('donor_id', session.id)
      return query.order('created_at').order('id').range(from, to).abortSignal(signal)
    }),
  ])
  const counts: RequestWorkspace['counts'] = {}
  for (let start = 0; start < requests.length; start += 250) {
    const { data, error } = await client.rpc('request_volunteer_counts', {
      target_request_ids: requests.slice(start, start + 250).map((request) => request.id),
    }).abortSignal(signal)
    if (error) throw new Error('Could not load volunteer counts.')
    for (const row of data) counts[row.request_id] = row.volunteer_count
  }
  return {
    requests: requests.map(fromRequest),
    responses: responses.map((row) => ({
      requestId: row.request_id, donor: row.donor_id, created: row.created_at, status: responseStatuses[row.status],
    })),
    counts,
  }
}

export async function createRequest(session: Session, input: RequestInput) {
  const { error } = await getSupabaseClient().from('blood_requests').insert({
    requester_id: session.id, blood_group: input.group, units_required: input.units, hospital_name: input.hospital,
    city: input.city, urgency: urgencyValues[input.urgency], required_by: input.deadline,
    description: input.description || null,
  })
  if (error) throw new Error('Could not publish the request. Check its details and try again.')
}

export async function setRequestStatus(session: Session, id: string, status: 'Fulfilled' | 'Cancelled') {
  const { data, error } = await getSupabaseClient().from('blood_requests')
    .update({ status: status === 'Fulfilled' ? 'fulfilled' : 'cancelled' })
    .eq('id', id).eq('requester_id', session.id).eq('status', 'open').select('id').maybeSingle()
  if (error || !data) throw new Error('Could not update this request. It may already be closed.')
}

export async function setResponse(session: Session, id: string, status: Response['status']) {
  const client = getSupabaseClient()
  if (status === 'Withdrawn') {
    const { error, data } = await client.from('donor_responses').update({ status: 'withdrawn' })
      .eq('request_id', id).eq('donor_id', session.id).eq('status', 'volunteered').select('id').maybeSingle()
    if (error || !data) throw new Error('Could not withdraw your response. It may have changed already.')
    return
  }

  const initial = await client.from('donor_responses').insert({ request_id: id, donor_id: session.id })
  if (!initial.error) return
  if (initial.error.code === '23514') throw new Error('This request is no longer open.')
  if (initial.error.code === '23505') {
    // Only a withdrawn response is reactivated. An existing active offer remains unchanged.
    const { error } = await client.from('donor_responses').update({ status: 'volunteered' })
      .eq('request_id', id).eq('donor_id', session.id).eq('status', 'withdrawn')
    if (!error) return
    if (error.code === '23514') throw new Error('This request is no longer open.')
  }
  throw new Error('Could not volunteer for this request. Try again.')
}

export type Volunteer = Database['public']['Functions']['request_volunteers']['Returns'][number]

export async function loadVolunteers(requestId: string, signal: AbortSignal): Promise<Volunteer[]> {
  const { data, error } = await getSupabaseClient().rpc('request_volunteers', {
    target_request_id: requestId,
  }).abortSignal(signal)
  if (error) throw new Error('Could not load volunteer details.')
  return data
}
