import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

export const requestBoardChannel = {
  topic: 'lifedrop:request-board',
  event: 'request_closed',
} as const

let client: SupabaseClient<Database> | undefined

export function getSupabaseClient(): SupabaseClient<Database> {
  if (client) return client

  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!url?.startsWith('https://') || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey ?? '')) {
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the LifeDrop project values.')
  }

  client = createClient<Database>(url, publishableKey)
  return client
}
