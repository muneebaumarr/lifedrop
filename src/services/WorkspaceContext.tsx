import { createContext, useContext, useState, type ReactNode } from 'react'
import { demoService } from './demo'
import type { LifeDropService, Workspace } from './model'

const WorkspaceContext = createContext<{ workspace: Workspace; refresh(): void; service: LifeDropService } | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState(demoService.read)
  return (
    <WorkspaceContext.Provider value={{ workspace, service: demoService, refresh: () => setWorkspace(demoService.read()) }}>
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) throw new Error('WorkspaceProvider is missing.')
  return context
}
