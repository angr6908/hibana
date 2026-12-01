import useSWR from 'swr'

import type { DriveResponse } from '../types'

import { driveListUrl } from './driveUrls'
import { getStoredToken } from './protectedRouteHandler'

const immutableOptions = {
  // Each folder is cached by key, so an already-visited folder renders instantly on return (no
  // flicker). A never-visited folder has no cached data, so `data` is undefined and FileListing
  // shows its loading state — rather than briefly showing the previous folder's contents, which
  // is why `keepPreviousData` is intentionally NOT set here.
  revalidateIfStale: false,
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
}

// The document head starts the first listing request during HTML parse (see _document.tsx). If
// that in-flight request matches this key, adopt it instead of issuing a second one — collapsing
// the post-hydration fetch out of the critical path. Only an unprotected path qualifies; a mismatch or a failed prefetch falls through to a normal request below.
function consumeListPrefetch(url: string, token?: string): Promise<any> | null {
  if (typeof window === 'undefined' || token) return null
  const pf = (window as any).__HIBANA_LIST_PREFETCH__
  if (!pf || pf.used) return null
  const reqPath = url.match(/[?&]path=([^&]*)/)?.[1] ?? '/'
  if (reqPath !== pf.path) return null
  pf.used = true
  return pf.promise as Promise<any>
}

export async function fetcher([url, token]: [url: string, token?: string]): Promise<any> {
  const prefetched = consumeListPrefetch(url, token)
  if (prefetched) {
    try {
      return await prefetched
    } catch {
      // Prefetch failed (e.g. the site isn't set up yet) — fall through to a normal request so the
      // real status/error still reaches SWR (401 -> password prompt, 404 -> not found, etc.).
    }
  }

  try {
    const headers = token ? { 'hibana-token': token } : undefined
    const response = await fetch(url, { headers })
    if (!response.ok) {
      const message = await response.text()
      throw { status: response.status, message }
    }
    return await response.json()
  } catch (err: any) {
    if (typeof err?.status === 'number') throw err
    throw { status: 0, message: err?.message ?? String(err) }
  }
}

export function useProtectedSWR(path: string = '') {
  const hashedToken = getStoredToken(path)
  const { data, error } = useSWR<DriveResponse>([driveListUrl(path), hashedToken], fetcher, immutableOptions)
  return { data, error, hashedToken }
}
