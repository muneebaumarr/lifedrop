import { ArrowRight, CheckCircle2, ClipboardList, Droplet, HeartHandshake, MapPin, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import { BloodGroupBadge, RequestCard } from '../components/requests/RequestCard'
import { AvailabilityToggle, Button, ButtonLink, Card, ConfirmationDialog, EmptyState, ErrorState, LoadingState, Modal } from '../components/ui/Controls'
import { useAuth } from '../services/AuthContext'
import { formatDate, type BloodRequest, type Profile, type Session } from '../services/model'
import { useWorkspace } from '../services/WorkspaceContext'
import type { Volunteer } from '../services/requests'

export function DonorDashboard() {
  const { session, profile } = useOutletContext<{ session: Session; profile: Profile }>()
  const { workspace, service } = useWorkspace()
  const { updateProfile } = useAuth()
  const [availabilityError, setAvailabilityError] = useState('')
  const [sending, setSending] = useState('')
  const open = workspace.requests.filter((request) => request.status === 'Open')
  const recommended = open.filter((request) =>
    request.group === profile.group || request.city.toLowerCase() === profile.city.toLowerCase(),
  )
  const responses = workspace.responses.filter((response) => response.donor === session.id).slice().reverse().slice(0, 3)
  const [error, setError] = useState('')

  return <>
    <header className="page-heading">
      <p className="eyebrow">Donor overview</p>
      <h1>You can make a difference.</h1>
      <p>Your community needs people like you.</p>
    </header>
    <div className="donor-summary">
      <section className="availability-card">
        <HandHeartIcon />
        <div><h2>Your availability</h2><p>Let requesters know when you’re open to volunteering.</p></div>
        <AvailabilityToggle value={profile.available} onChange={async (available) => {
          setAvailabilityError('')
          try { await updateProfile({ available }) }
          catch { setAvailabilityError('Could not change your availability. Try again.') }
        }} />
      </section>
      <Card className="profile-stat"><BloodGroupBadge group={profile.group} /><div><p>Blood group</p><h3>{profile.group || 'Add your group'}</h3></div></Card>
      <Card className="profile-stat"><span className="feature-icon"><MapPin size={23} aria-hidden="true" /></span><div><p>City</p><h3>{profile.city || 'Add your city'}</h3></div></Card>
    </div>
    {availabilityError && <ErrorState>{availabilityError}</ErrorState>}
    <section className="dashboard-section">
      <div className="section-heading"><div><h2>{recommended.length ? 'Relevant blood requests' : 'Active blood requests'}</h2><p>Find requests by city and blood group. Hospitals confirm compatibility.</p></div><ButtonLink to="/requests" tone="secondary">View request board <ArrowRight size={17} /></ButtonLink></div>
      {error && <ErrorState>{error}</ErrorState>}
      {open.length ? <div className="request-grid">{(recommended.length ? recommended : open).slice(0, 3).map((request) => {
        const active = workspace.responses.filter((response) => response.requestId === request.id && response.status === 'Volunteered')
        const volunteered = active.some((response) => response.donor === session.id)
        return <RequestCard key={request.id} request={request} count={workspace.counts[request.id] ?? 0}>
          <Button disabled={volunteered || !!sending} onClick={async () => {
            setSending(request.id)
            try { await service.setResponse(session, request.id, 'Volunteered'); setError('') }
            catch (failure) { setError((failure as Error).message) }
            finally { setSending('') }
          }}>{volunteered ? 'Volunteered' : sending === request.id ? 'Sending…' : 'I can help'}</Button>
        </RequestCard>
      })}</div> : <EmptyState title="No open requests yet" />}
    </section>
    <section className="dashboard-section">
      <div className="section-heading"><h2>Recent volunteer responses</h2><ButtonLink to="/donor/responses" tone="secondary">My responses</ButtonLink></div>
      {responses.length ? <Card>{responses.map((response) => <div className="list-row" key={response.requestId}><strong>{workspace.requests.find((request) => request.id === response.requestId)?.hospital}</strong><span className="badge">{response.status}</span></div>)}</Card> : <EmptyState title="You haven’t volunteered yet">Your responses will appear here when you offer to help.</EmptyState>}
    </section>
  </>
}

function HandHeartIcon() {
  return <HeartHandshake size={30} className="shrink-0" aria-hidden="true" />
}

function VolunteerDetails({ requestId }: { requestId: string }) {
  const { revision, service: { loadVolunteers } } = useWorkspace()
  const [result, setResult] = useState<{ revision: number; volunteers: Volunteer[] } | null>(null)
  const [failedRevision, setFailedRevision] = useState<number>()

  useEffect(() => {
    const controller = new AbortController()
    void loadVolunteers(requestId, controller.signal).then((volunteers) => {
      if (!controller.signal.aborted) setResult({ revision, volunteers })
    }).catch(() => {
      if (!controller.signal.aborted) setFailedRevision(revision)
    })
    return () => controller.abort()
  }, [requestId, revision, loadVolunteers])

  if (failedRevision === revision) return <ErrorState>Could not load volunteer details. Close the request and try again.</ErrorState>
  if (result?.revision !== revision) return <LoadingState>Loading volunteer details…</LoadingState>
  if (!result.volunteers.length) return <p>No active volunteer responses.</p>
  return result.volunteers.map((volunteer) => <p key={volunteer.donor_id} className="break-words">
    {volunteer.full_name}{volunteer.contact_info ? ' · ' + volunteer.contact_info : ''}
  </p>)
}

export function RequesterDashboard() {
  const { session, profile } = useOutletContext<{ session: Session; profile: Profile }>()
  const { workspace, service } = useWorkspace()
  const [selected, setSelected] = useState('')
  const [saving, setSaving] = useState(false)
  const [pending, setPending] = useState<'Fulfilled' | 'Cancelled' | null>(null)
  const [error, setError] = useState('')
  const own = workspace.requests.filter((request) => request.owner === session.id)
  const incoming = workspace.responses.filter((response) => response.status === 'Volunteered' && own.some((request) => request.id === response.requestId))
  const active = own.filter((request) => request.status === 'Open')
  const history = own.filter((request) => request.status !== 'Open')
  const detail = own.find((request) => request.id === selected)
  const stats = [
    { label: 'Active requests', count: active.length, icon: ClipboardList },
    { label: 'Volunteer responses', count: incoming.length, icon: HeartHandshake },
    { label: 'Fulfilled requests', count: history.filter((request) => request.status === 'Fulfilled').length, icon: CheckCircle2 },
  ]

  function cards(items: BloodRequest[]) {
    return <div className="request-grid">{items.map((request) => <RequestCard key={request.id} request={request} count={incoming.filter((response) => response.requestId === request.id).length}>
      <Button tone="secondary" onClick={() => { setSelected(request.id); setError('') }}>View details</Button>
    </RequestCard>)}</div>
  }

  return <>
    <header className="page-heading heading-with-action">
      <div><p className="eyebrow">Requester overview</p><h1>Welcome, {profile.name.split(' ')[0] || 'friend'}.</h1><p>Manage requests and keep track of offers to help.</p></div>
      <ButtonLink to="/requests/new"><Plus size={18} aria-hidden="true" />Create blood request</ButtonLink>
    </header>
    <div className="requester-summary">{stats.map(({ label, count, icon: Icon }) => <Card key={label} className="profile-stat">
      <span className="feature-icon"><Icon size={23} aria-hidden="true" /></span><div><p>{label}</p><h3>{count}</h3></div>
    </Card>)}</div>
    <section className="dashboard-section"><h2>Active requests</h2>{active.length ? cards(active) : <EmptyState title="No active requests">Create a request to start coordinating with volunteers.</EmptyState>}</section>
    <section className="dashboard-section"><h2>Incoming donor responses</h2>
      {incoming.length ? <Card>{incoming.map((response) => {
        const request = own.find((item) => item.id === response.requestId)
        return <div className="list-row" key={response.requestId + response.donor}>
          <div><strong>Volunteer offer</strong><p>{request?.hospital} · {formatDate(response.created)}</p></div>
          <Button tone="secondary" onClick={() => { setSelected(response.requestId); setError('') }}>View volunteer details</Button>
        </div>
      })}</Card> : <EmptyState title="No volunteer responses yet" />}
    </section>
    <section className="dashboard-section"><h2>Request history</h2>{history.length ? cards(history) : <EmptyState title="No closed requests yet" />}</section>
    {detail && !pending && <Modal title={detail.hospital} close={() => setSelected('')}>
      <p className="mt-3">{detail.city} · {detail.urgency} · {detail.status}</p>
      <p className="mt-3 flex items-center gap-2"><Droplet size={18} aria-hidden="true" />{detail.group} · {detail.units} units required</p>
      <p className="mt-2">Needed by {formatDate(detail.deadline)}</p>
      {detail.description && <p className="mt-2 break-words">{detail.description}</p>}
      <h3 className="mt-5">Volunteer responses</h3>
      <VolunteerDetails key={detail.id} requestId={detail.id} />
      {error && <ErrorState>{error}</ErrorState>}
      {detail.status === 'Open' && <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={() => setPending('Fulfilled')}>Mark fulfilled</Button>
        <Button tone="secondary" onClick={() => setPending('Cancelled')}>Cancel request</Button>
      </div>}
    </Modal>}
    {detail && pending && <ConfirmationDialog title={pending === 'Fulfilled' ? 'Mark this request fulfilled?' : 'Cancel this request?'} message="The request will be removed from the active board." action={pending === 'Fulfilled' ? 'Mark fulfilled' : 'Cancel request'} danger={pending === 'Cancelled'} close={() => setPending(null)} confirm={async () => {
      if (saving) return
      setSaving(true)
      try { await service.setRequestStatus(session, detail.id, pending); setSelected('') }
      catch (failure) { setError((failure as Error).message) }
      finally { setSaving(false); setPending(null) }
    }} />}
  </>
}
