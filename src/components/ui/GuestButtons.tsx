import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { accountHome, useAuth } from '../../services/AuthContext'
import type { Role } from '../../services/model'
import { Button, ErrorState } from './Controls'

export function GuestButtons() {
  const { state, continueAs } = useAuth()
  const navigate = useNavigate()
  const [pending, setPending] = useState<Role>()
  const [error, setError] = useState('')

  if (state.status === 'signed-in') {
    return <Button onClick={() => navigate(accountHome(state.session))}>Continue to dashboard <ArrowRight size={18} aria-hidden="true" /></Button>
  }

  async function start(role: Role) {
    setPending(role)
    setError('')
    try {
      await continueAs(role)
      navigate('/continue', { replace: true })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Guest access is unavailable.')
    } finally {
      setPending(undefined)
    }
  }

  return <div className="space-y-3">
    <div className="flex flex-wrap gap-3">
      <Button disabled={!!pending || state.status === 'loading'} onClick={() => void start('donor')}>
        {pending === 'donor' ? 'Starting guest session…' : 'Continue as Donor'} <ArrowRight size={18} aria-hidden="true" />
      </Button>
      <Button tone="secondary" disabled={!!pending || state.status === 'loading'} onClick={() => void start('requester')}>
        {pending === 'requester' ? 'Starting guest session…' : 'Continue as Requester'}
      </Button>
    </div>
    {error && <ErrorState>{error}</ErrorState>}
  </div>
}
