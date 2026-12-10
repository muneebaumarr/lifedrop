import { useState, type FormEvent } from 'react'
import { useNavigate, useOutletContext } from 'react-router'
import { Button, ButtonLink, Card, ErrorState, Input, Select } from '../components/ui/Controls'
import { bloodGroups, urgencies, type BloodGroup, type Session, type Urgency } from '../services/model'
import { useWorkspace } from '../services/WorkspaceContext'

export function RequestForm() {
  const { session } = useOutletContext<{ session: Session }>()
  const { service } = useWorkspace()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const hospital = String(data.get('hospital')).trim()
    const city = String(data.get('city')).trim()
    const deadline = new Date(String(data.get('deadline')))
    if (!hospital || !city || !Number.isFinite(deadline.getTime()) || deadline.getTime() <= Date.now()) {
      setError('Enter a hospital and city, and choose a deadline in the future.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await service.createRequest(session, {
        group: data.get('group') as BloodGroup, units: Number(data.get('units')), hospital, city,
        urgency: data.get('urgency') as Urgency, deadline: deadline.toISOString(), description: String(data.get('description')).trim(),
      })
      navigate('/requester/dashboard')
    } catch (failure) {
      setError((failure as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return <>
    <header className="page-heading"><h1>Create a blood request</h1><p>Share the details volunteers need to coordinate with the hospital.</p></header>
    <Card className="form-card">
      <form onSubmit={submit} className="form-stack">
        <div className="form-grid">
          <Select label="Blood group" name="group" required defaultValue=""><option value="" disabled>Select a group</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</Select>
          <Input label="Units required" name="units" type="number" required min={1} step={1} />
          <Input label="Hospital name" name="hospital" required maxLength={120} />
          <Input label="City" name="city" required maxLength={80} />
          <Select label="Urgency" name="urgency">{urgencies.map((urgency) => <option key={urgency}>{urgency}</option>)}</Select>
          <Input label="Required date and time" name="deadline" type="datetime-local" required />
        </div>
        <label className="field">Description (optional)<textarea className="control" name="description" rows={4} maxLength={300} aria-describedby="description-note" /></label>
        <p id="description-note" className="text-sm">Avoid patient names, diagnoses and other private information.</p>
        {error && <ErrorState>{error}</ErrorState>}
        <div className="flex flex-wrap gap-3"><Button type="submit" disabled={busy}>{busy ? 'Publishing…' : 'Publish request'}</Button><ButtonLink to="/requester/dashboard" tone="secondary">Back to dashboard</ButtonLink></div>
      </form>
    </Card>
  </>
}
