import { useState, type FormEvent } from 'react'
import { useNavigate, useOutletContext } from 'react-router'
import { AvailabilityToggle, Button, Card, ErrorState, Input, Select } from '../components/ui/Controls'
import { emptyProfile } from '../services/fixtures'
import { bloodGroups, type BloodGroup, type Session } from '../services/model'
import { useWorkspace } from '../services/WorkspaceContext'

export function ProfilePage({ onboarding = false }: { onboarding?: boolean }) {
  const { session } = useOutletContext<{ session: Session }>()
  const { workspace, service, refresh } = useWorkspace()
  const profile = workspace.profiles[session.id] ?? emptyProfile
  const [available, setAvailable] = useState(profile.available)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const city = String(form.get('city')).trim()
    if (!name || !city) { setError('Enter your full name and city.'); return }
    service.updateProfile(session, {
      name, city, available, group: (form.get('group') ?? '') as BloodGroup | '',
      contact: String(form.get('contact') ?? '').trim(), shareContact: form.has('share'),
    })
    refresh()
    setError('')
    if (onboarding) navigate('/donor/dashboard')
    else setSaved(true)
  }

  return <>
    <header className="page-heading"><h1>{onboarding ? 'Set up your donor profile' : 'My profile'}</h1><p>{onboarding ? 'Add your city, blood group and availability to find relevant requests.' : 'Update your personal details and sharing preferences.'}</p></header>
    <Card className="form-card">
      <form className="form-stack" onSubmit={submit} onChange={() => setSaved(false)}>
        <div className="form-grid">
          <Input label="Full name" name="name" defaultValue={profile.name} required maxLength={100} />
          <Input label="City" name="city" defaultValue={profile.city} required maxLength={80} />
          {session.role === 'donor' && <Select label="Blood group" name="group" required defaultValue={profile.group}><option value="" disabled>Select a group</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</Select>}
        </div>
        {session.role === 'donor' && <>
          <AvailabilityToggle value={available} onChange={setAvailable} />
          <div className="privacy-box">
            <h2>Contact sharing</h2>
            <p className="my-2 text-sm">Opt in to display your contact details to the requester when you actively volunteer for their request.</p>
            <Input label="Contact details (optional)" name="contact" defaultValue={profile.contact} maxLength={160} aria-describedby="preview-contact" />
            <p id="preview-contact" className="my-2 text-sm">The preview saves details in this browser. Use fictional contact information.</p>
            <label className="checkbox-label"><input type="checkbox" name="share" defaultChecked={profile.shareContact} /> Share my contact details when I volunteer</label>
          </div>
        </>}
        {error && <ErrorState>{error}</ErrorState>}
        {saved && <p role="status" className="font-semibold text-forest">Profile saved.</p>}
        <Button className="self-start" type="submit">{onboarding ? 'Save and continue' : 'Save profile'}</Button>
      </form>
    </Card>
  </>
}
