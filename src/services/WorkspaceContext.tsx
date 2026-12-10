import type { LifeDropService, Workspace } from './model'

const workspace: Workspace = { requests: [], responses: [], profiles: {}, session: null }

function unavailable(): never {
  throw new Error('Blood request and volunteer actions will become available when the request service is connected.')
}

const service: Pick<LifeDropService, 'createRequest' | 'setRequestStatus' | 'setResponse'> = {
  createRequest: unavailable,
  setRequestStatus: unavailable,
  setResponse: unavailable,
}

export function useWorkspace() {
  return { workspace, service }
}
