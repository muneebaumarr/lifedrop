import { CalendarDays, Droplet, MapPin, UsersRound } from 'lucide-react'
import { formatDate, type BloodGroup, type BloodRequest, type Urgency } from '../../services/model'
import { Card } from '../ui/Controls'
import type { ReactNode } from 'react'

export function BloodGroupBadge({ group }: { group: BloodGroup | '' }) {
  return <span className="blood-badge">{group || '—'}</span>
}

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  return <span className={`badge ${urgency === 'Standard' ? '' : 'badge-alert'}`}>{urgency}</span>
}

export function RequestCard({ request, count, children }: { request: BloodRequest; count: number; children?: ReactNode }) {
  return <Card className="request-card">
    <div className="flex items-start justify-between gap-3">
      <BloodGroupBadge group={request.group} />
      <UrgencyBadge urgency={request.urgency} />
    </div>
    <div>
      <h3>{request.hospital}</h3>
      <p className="mt-1 flex items-center gap-2 text-sm"><MapPin size={15} aria-hidden="true" />{request.city}</p>
    </div>
    <div className="request-meta">
      <span><Droplet size={16} aria-hidden="true" />{request.units} {request.units === 1 ? 'unit' : 'units'} required</span>
      <span><CalendarDays size={16} aria-hidden="true" />{formatDate(request.deadline)}</span>
      <span><UsersRound size={16} aria-hidden="true" />{count} volunteer {count === 1 ? 'response' : 'responses'}</span>
    </div>
    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-sage pt-4">
      <span className="badge">{request.status}</span>
      {children}
    </div>
  </Card>
}
