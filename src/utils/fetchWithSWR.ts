import useSWR from 'swr'

import type { DriveResponse } from '../types'

import { driveListUrl } from './driveUrls'
import { getStoredToken } from './protectedRouteHandler'
import { useRememberedFolder } from './rememberedFolders'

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

// Drive data loaded ahead of a visit (see preloadDrivePath), by URL and token. A hover is followed by
// a click within moments; a preload older than this is fetched again, so a page still shows an edited
// file within a minute and never gets a download link that has since expired.
const preloads = new Map<string, { at: number; request: Promise<any> }>()
const preloadLifetime = 30_000

function consumePreload(url: string, token?: string): Promise<any> | null {
  const key = `${url} ${token ?? ''}`
  const preload = preloads.get(key)
  if (!preload) return null
  preloads.delete(key)
  return Date.now() - preload.at < preloadLifetime ? preload.request : null
}

/** Starts loading a drive path's data ahead of a visit; the visit's fetch adopts it. */
export function preloadDrivePath(path: string) {
  const url = driveListUrl(path)
  const token = getStoredToken(path) ?? undefined
  const key = `${url} ${token ?? ''}`
  const known = preloads.get(key)
  if (known && Date.now() - known.at < preloadLifetime) return
  const loading = request(url, token)
  loading.catch(() => {}) // A failed preload is simply fetched again on the visit.
  preloads.set(key, { at: Date.now(), request: loading })
}

export async function fetcher([url, token]: [url: string, token?: string]): Promise<any> {
  const prefetched = consumeListPrefetch(url, token) ?? consumePreload(url, token)
  if (prefetched) {
    try {
      return await prefetched
    } catch {
      // Prefetch failed (e.g. the site isn't set up yet) — fall through to a normal request so the
      // real status/error still reaches SWR (401 -> password prompt, 404 -> not found, etc.).
    }
  }
  return request(url, token)
}

async function request(url: string, token?: string): Promise<any> {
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
  const url = driveListUrl(path)
  const { data, error } = useSWR<DriveResponse>([url, hashedToken], fetcher, immutableOptions)
  // A folder this browser opened before shows its last listing until the fresh one arrives.
  const remembered = useRememberedFolder(hashedToken ? null : url, data)
  return { data: data ?? (error ? undefined : remembered), error, hashedToken }
}
