import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { BloodGroupBadge } from '../components/requests/RequestCard'
import { Button, ButtonLink, Card, ConfirmationDialog, EmptyState, ErrorState } from '../components/ui/Controls'
import { formatDate, type Session } from '../services/model'
import { useWorkspace } from '../services/WorkspaceContext'

export function ResponsesPage() {
  const { session } = useOutletContext<{ session: Session }>()
  const { workspace, service } = useWorkspace()
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const entries = workspace.responses.filter((response) => response.donor === session.id).slice().reverse()

  return <>
    <header className="page-heading heading-with-action">
      <div><h1>My responses</h1><p>Track the requests you’ve offered to help with.</p></div>
      <ButtonLink to="/requests" tone="secondary">Browse requests</ButtonLink>
    </header>
    {error && <ErrorState>{error}</ErrorState>}
    {entries.length ? <Card>{entries.map((response) => {
      const request = workspace.requests.find((item) => item.id === response.requestId)
      if (!request) return null
      return <article key={response.requestId} className="list-row">
        <BloodGroupBadge group={request.group} />
        <div className="min-w-0 grow"><h3>{request.hospital}</h3><p>{request.city} · Responded {formatDate(response.created)}</p></div>
        <div className="flex flex-wrap gap-2"><span className="badge">Request {request.status.toLowerCase()}</span><span className="badge">{response.status}</span></div>
        {response.status === 'Volunteered' && <Button tone="secondary" onClick={() => setPending(request.id)}>Withdraw response</Button>}
      </article>
    })}</Card> : <EmptyState title="No responses yet">Open the request board to find a request you can help with.</EmptyState>}
    {pending && <ConfirmationDialog title="Withdraw your response?" message="The requester will no longer see you as an active volunteer." action="Withdraw response" close={() => setPending('')} confirm={async () => {
      if (busy) return
      setBusy(true)
      try { await service.setResponse(session, pending, 'Withdrawn'); setError('') }
      catch (failure) { setError((failure as Error).message) }
      finally { setBusy(false); setPending('') }
    }} />}
  </>
}
