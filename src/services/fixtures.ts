import type { Profile, RequestInput, Workspace } from './model'

export const demoIds = { donor: 'demo-donor', requester: 'demo-requester' }

export const emptyProfile: Profile = {
  name: '', group: '', city: '', available: false, contact: '', shareContact: false,
}

const examples: RequestInput[] = [
  { group: 'A+', units: 2, hospital: 'Cedar Community Hospital', city: 'Peshawar', urgency: 'Urgent', deadline: '', description: 'Demo request. Coordinate any real donation with a hospital.' },
  { group: 'O-', units: 1, hospital: 'Maple Gardens Medical Center', city: 'Islamabad', urgency: 'Critical', deadline: '', description: '' },
  { group: 'B+', units: 3, hospital: 'Riverside Community Clinic', city: 'Peshawar', urgency: 'Standard', deadline: '', description: '' },
]

export function createFixtures(): Workspace {
  const now = Date.now()
  return {
    session: null,
    profiles: {
      [demoIds.donor]: { ...emptyProfile, name: 'Sana', group: 'A+', city: 'Peshawar', available: true },
      [demoIds.requester]: { ...emptyProfile, name: 'Amina', city: 'Peshawar' },
      'demo-volunteer': { ...emptyProfile, name: 'Bilal', group: 'A+', city: 'Peshawar' },
    },
    requests: examples.map((input, index) => ({
      ...input, id: 'example-' + index, owner: demoIds.requester, status: 'Open',
      deadline: new Date(now + (index + 1) * 86_400_000).toISOString(),
      created: new Date(now - index * 3_600_000).toISOString(),
    })),
    responses: [{ requestId: 'example-0', donor: 'demo-volunteer', status: 'Volunteered', created: new Date(now).toISOString() }],
  }
}
