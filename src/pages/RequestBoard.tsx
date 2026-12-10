import { useState } from 'react'
import { Link, useOutletContext } from 'react-router'
import { RequestCard } from '../components/requests/RequestCard'
import { Button, EmptyState, ErrorState, Input, LoadingState, Select } from '../components/ui/Controls'
import { bloodGroups, urgencies, type BloodRequest, type Response, type Session } from '../services/model'
import { useWorkspace } from '../services/WorkspaceContext'

export function RequestBoard() {
  const { session } = useOutletContext<{ session: Session }>()
  const { workspace, service } = useWorkspace()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  return <RequestBoardView requests={workspace.requests} responses={workspace.responses} counts={workspace.counts} busy={busy} session={session}
    actionError={error} volunteer={async (id) => {
      setBusy(id)
      try { await service.setResponse(session, id, 'Volunteered'); setError('') }
      catch (failure) { setError((failure as Error).message) }
      finally { setBusy('') }
    }} />
}

export function RequestBoardView({ requests, responses, counts, busy, session, volunteer, loading, loadError, actionError }: {
  requests: BloodRequest[]; responses: Response[]; counts: Record<string, number>; busy: string; session: Session; volunteer(id: string): void;
  loading?: boolean; loadError?: string; actionError?: string
}) {
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const [city, setCity] = useState('')
  const [urgency, setUrgency] = useState('')
  const [sort, setSort] = useState('urgency')
  const active = requests.filter((request) => request.status === 'Open')
  const cities = [...new Set(active.map((request) => request.city))].sort()
  const term = search.trim().toLowerCase()
  const filtered = active.filter((request) =>
    (!term || (request.hospital + ' ' + request.city).toLowerCase().includes(term)) &&
    (!group || request.group === group) && (!city || request.city === city) && (!urgency || request.urgency === urgency),
  ).sort((a, b) => (sort === 'urgency' ? urgencies.indexOf(b.urgency) - urgencies.indexOf(a.urgency) : 0) || b.created.localeCompare(a.created))

  return <>
    <header className="page-heading"><p className="eyebrow">Request board</p><h1>Find a blood request</h1><p>Search active requests. Your hospital confirms eligibility and compatibility.</p></header>
    <div className="filter-bar">
      <Input label="Search" type="search" placeholder="Hospital or city" value={search} onChange={(event) => setSearch(event.target.value)} />
      <Select label="Blood group" value={group} onChange={(event) => setGroup(event.target.value)}>
        <option value="">All groups</option>{bloodGroups.map((item) => <option key={item}>{item}</option>)}
      </Select>
      <Select label="City" value={city} onChange={(event) => setCity(event.target.value)}>
        <option value="">All cities</option>{cities.map((item) => <option key={item}>{item}</option>)}
      </Select>
      <Select label="Urgency" value={urgency} onChange={(event) => setUrgency(event.target.value)}>
        <option value="">Any urgency</option>{urgencies.map((item) => <option key={item}>{item}</option>)}
      </Select>
      <Select label="Sort by" value={sort} onChange={(event) => setSort(event.target.value)}><option value="urgency">Most urgent</option><option value="recent">Newest first</option></Select>
    </div>
    {actionError && <ErrorState>{actionError}</ErrorState>}
    {loading ? <LoadingState>Loading blood requests…</LoadingState> : loadError ? <ErrorState>{loadError}</ErrorState> : <>
      <p role="status" className="my-4 text-sm font-semibold">{filtered.length} {filtered.length === 1 ? 'request' : 'requests'} found</p>
      {filtered.length ? <div className="request-grid">{filtered.map((request) => {
        const activeResponses = responses.filter((response) => response.requestId === request.id && response.status === 'Volunteered')
        const volunteered = activeResponses.some((response) => response.donor === session.id)
        return <RequestCard key={request.id} request={request} count={counts[request.id] ?? 0}>
          {session.role === 'donor' ? <Button disabled={volunteered || !!busy} onClick={() => volunteer(request.id)}>{volunteered ? 'Volunteered' : busy === request.id ? 'Sending…' : 'I can help'}</Button> :
            <Link className="text-link text-sm" to="/requester/dashboard">My requests</Link>}
        </RequestCard>
      })}</div> : <EmptyState title="No matching requests">Try another search or change your filters.</EmptyState>}
    </>}
  </>
}
