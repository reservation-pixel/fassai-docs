/**
 * Repository provider — the one line that changes when the API backend lands.
 *
 *   import { ApiRepository } from './api/repo'
 *   const repository: Repository = new ApiRepository(import.meta.env.VITE_API_URL)
 */
import { LocalRepository } from './local/repo'
import type { Repository } from './repository'

export const repository: Repository = new LocalRepository()

let ready: Promise<void> | null = null
export function initRepository(): Promise<void> {
  if (!ready) ready = repository.init()
  return ready
}

export type { Repository } from './repository'
export * from './types'
