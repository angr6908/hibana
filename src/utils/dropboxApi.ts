/**
 * Minimal Dropbox HTTP API v2 client.
 *
 * Credentials come from env (DROPBOX_APP_KEY / DROPBOX_APP_SECRET / DROPBOX_REFRESH_TOKEN); the
 * short-lived access token is refreshed on demand and kept in memory, so there is no OAuth UI and
 * no token store. To keep API usage low, temporary download links and `.password` contents are
 * cached in memory, folders are listed in as few calls as possible, and only one call is made per
 * file or folder view.
 */
import type { Dimensions, DriveItem } from '../types'
import { normalizePath } from './drivePath'
import { getEnv } from './env'
import { isHttpError } from './http'
import { compareHashedToken } from './protectedRouteHandler'
import siteConfig from './siteConfig'

const API = 'https://api.dropboxapi.com/2'
const CONTENT = 'https://content.dropboxapi.com/2'
const TOKEN_URL = 'https://api.dropboxapi.com/oauth2/token'

const credentials = {
  appKey: getEnv('DROPBOX_APP_KEY'),
  appSecret: getEnv('DROPBOX_APP_SECRET'),
  refreshToken: getEnv('DROPBOX_REFRESH_TOKEN'),
}

export const basePath = normalizePath(siteConfig.baseDirectory).replace(/\/$/, '')

/** App path (already decoded, e.g. `/a/b.txt`) -> Dropbox path. The Dropbox root is `''`. */
export function dropboxPath(path: string): string {
  const fullPath = normalizePath(`${basePath}/${path}`)
  return fullPath === '/' ? '' : fullPath
}

// ---------------------------------------------------------------------------------------------
// Small in-memory TTL cache (per serverless instance).

type CacheEntry<T> = { value: T; expiresAt: number }

function ttlCache<T>(ttlMs: number, maxEntries = 1000) {
  const map = new Map<string, CacheEntry<T>>()
  const inFlight = new Map<string, Promise<T>>()
  return async (key: string, load: () => Promise<T>): Promise<T> => {
    const hit = map.get(key)
    if (hit && hit.expiresAt > Date.now()) return hit.value
    const pending = inFlight.get(key)
    if (pending) return pending
    const promise = load()
      .then(value => {
        if (map.size >= maxEntries) map.delete(map.keys().next().value as string)
        map.set(key, { value, expiresAt: Date.now() + ttlMs })
        return value
      })
      .finally(() => inFlight.delete(key))
    inFlight.set(key, promise)
    return promise
  }
}

// ---------------------------------------------------------------------------------------------
// Access token

let cachedToken: { token: string; expiresAt: number } | null = null
let refreshing: Promise<string> | null = null

const httpError = (status: number, data: unknown) => ({ response: { status, data } })

async function toHttpError(res: Response) {
  const text = await res.text().catch(() => '')
  let data: any = text
  try {
    data = JSON.parse(text)
  } catch {}
  const summary: string = typeof data?.error_summary === 'string' ? data.error_summary : ''
  // Dropbox reports a missing path as 409 `path/not_found/..`; the front end expects a 404.
  const status = res.status === 409 && /not_found/.test(summary) ? 404 : res.status
  return httpError(status, summary || data?.error_description || data)
}

async function refreshAccessToken(): Promise<string> {
  const { appKey, appSecret, refreshToken } = credentials
  if (!appKey || !appSecret || !refreshToken) {
    throw httpError(500, 'Dropbox is not configured: set DROPBOX_APP_KEY, DROPBOX_APP_SECRET and DROPBOX_REFRESH_TOKEN.')
  }
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: appKey,
      client_secret: appSecret,
    }),
  })
  if (!res.ok) throw await toHttpError(res)
  const data = (await res.json()) as { access_token: string; expires_in: number }
  cachedToken = { token: data.access_token, expiresAt: Date.now() + Math.max(data.expires_in - 300, 60) * 1000 }
  return cachedToken.token
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.token
  refreshing ??= refreshAccessToken().finally(() => {
    refreshing = null
  })
  return refreshing
}

// ---------------------------------------------------------------------------------------------
// Transport

// Content endpoints take their JSON argument in a header, which must be ASCII-only.
const headerSafeJson = (value: unknown) =>
  JSON.stringify(value).replace(/[\u007f-￿]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)

async function call(url: string, init: (token: string) => RequestInit): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    if (process.env.NODE_ENV === 'development') console.log(`[dropbox] ${url.replace(/^https:\/\/[^/]+\/2\//, '')}`)
    const res = await fetch(url, init(await getAccessToken()))
    if (res.ok) return res
    // A token revoked or expired early: drop it and retry once with a fresh one.
    if (res.status === 401 && attempt === 0) {
      cachedToken = null
      continue
    }
    throw await toHttpError(res)
  }
}

export async function rpc<T = any>(endpoint: string, body: unknown): Promise<T> {
  const res = await call(`${API}/${endpoint}`, token => ({
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }))
  return (await res.json()) as T
}

export function contentDownload(endpoint: string, arg: unknown): Promise<Response> {
  return call(`${CONTENT}/${endpoint}`, token => ({
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Dropbox-API-Arg': headerSafeJson(arg) },
  }))
}

// ---------------------------------------------------------------------------------------------
// Files

export type DropboxEntry = {
  '.tag': 'file' | 'folder' | 'deleted'
  id: string
  name: string
  path_display?: string
  path_lower?: string
  size?: number
  client_modified?: string
  server_modified?: string
  content_hash?: string
}

/** Convert Dropbox metadata to the drive item shape the front end renders. */
export function toDriveItem(entry: DropboxEntry): DriveItem {
  if (entry['.tag'] === 'folder') {
    return { id: entry.id, name: entry.name, size: 0, lastModifiedDateTime: '', folder: {} }
  }
  return {
    id: entry.id,
    name: entry.name,
    size: entry.size ?? 0,
    lastModifiedDateTime: entry.client_modified ?? entry.server_modified ?? '',
    file: { hashes: { contentHash: entry.content_hash } },
  }
}

const byFolderThenName = (a: DriveItem, b: DriveItem) =>
  Number(Boolean(b.folder)) - Number(Boolean(a.folder)) ||
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })

const maxListedEntries = 10_000

/**
 * `.password` files hold a protected route's password. They are never listed, searched or served.
 * Case-insensitive, because Dropbox paths are: `.PASSWORD` names the same file.
 */
export const isPasswordFile = (path: string) => /(^|\/)\.password$/i.test(path)

/** A whole folder, sorted, in as few calls as Dropbox allows (2000 entries per call). */
export async function listFolder(path: string): Promise<DriveItem[]> {
  let page = await rpc<{ entries: DropboxEntry[]; cursor: string; has_more: boolean }>('files/list_folder', {
    path,
    limit: 2000,
  })
  const entries = [...page.entries]
  while (page.has_more && entries.length < maxListedEntries) {
    page = await rpc('files/list_folder/continue', { cursor: page.cursor })
    entries.push(...page.entries)
  }
  return entries
    .filter(entry => entry['.tag'] !== 'deleted' && !isPasswordFile(entry.name))
    .map(toDriveItem)
    .sort(byFolderThenName)
}

export type TemporaryLink = { metadata: DropboxEntry; link: string }

// A link serves the file as it was when the link was made, and works for 4 hours. Dropbox is asked
// again after a minute, as often as folder listings refresh by default, so an edited file shows up
// as soon as a new one would. While the file is unchanged the first link is kept for up to 2 hours:
// browsers can reuse what they downloaded, and a handed-out link still has 2 hours left.
const linkRecheckMs = 60 * 1000
const linkReuseMs = 2 * 60 * 60 * 1000
const links = new Map<string, { value: TemporaryLink; madeAt: number; checkedAt: number }>()
const linkRequests = new Map<string, Promise<TemporaryLink>>()

/**
 * File metadata plus a direct download link, in a single call. A caller that knows the file's
 * current content hash passes it as `version`, so a link for another version is never reused.
 */
export function getTemporaryLink(path: string, version?: unknown): Promise<TemporaryLink> {
  const key = path.toLowerCase()
  const cached = links.get(key)
  const otherVersion = typeof version === 'string' && version !== '' && cached?.value.metadata.content_hash !== version
  if (cached && Date.now() - cached.checkedAt < linkRecheckMs && !otherVersion) return Promise.resolve(cached.value)

  const pending = linkRequests.get(key)
  if (pending) return pending
  const request = rpc<TemporaryLink>('files/get_temporary_link', { path })
    .then(fresh => {
      const now = Date.now()
      const previous = links.get(key)
      const unchanged =
        previous &&
        now - previous.madeAt < linkReuseMs &&
        previous.value.metadata.content_hash === fresh.metadata.content_hash
      const entry = unchanged
        ? { value: { metadata: fresh.metadata, link: previous.value.link }, madeAt: previous.madeAt, checkedAt: now }
        : { value: fresh, madeAt: now, checkedAt: now }
      links.delete(key)
      links.set(key, entry)
      if (links.size > 1000) links.delete(links.keys().next().value as string)
      return entry.value
    })
    .finally(() => linkRequests.delete(key))
  linkRequests.set(key, request)
  return request
}

/** Photos and videos, which Dropbox reports dimensions for. It reports none for PNG, GIF or WebP. */
export const mediaExtension =
  /\.(jpe?g|heic|heif|tiff?|mp4|m4v|mov|webm|mkv|avi|wmv|flv|3gp|mpe?g|mts|m2ts)$/i

const knownDimensions = new Map<string, { contentHash?: string; dimensions?: Dimensions }>()

async function askDimensions(path: string): Promise<Dimensions | undefined> {
  type Metadata = { media_info?: { '.tag': string; metadata?: { dimensions?: Partial<Dimensions> } } }
  const metadata = await rpc<Metadata>('files/get_metadata', { path, include_media_info: true }).catch(() => undefined)
  const { width, height } = metadata?.media_info?.metadata?.dimensions ?? {}
  return width && height ? { width, height } : undefined
}

/**
 * A photo's or video's dimensions, so a page can hold its exact space before it loads. Asked
 * alongside `link`, a call of the same speed, so it adds no wait; dimensions already known for the
 * same content are reused.
 */
export async function getDimensions(path: string, link: Promise<TemporaryLink>): Promise<Dimensions | undefined> {
  const key = path.toLowerCase()
  const known = knownDimensions.get(key)
  const asking = known ? undefined : askDimensions(path)
  const contentHash = (await link).metadata.content_hash
  if (known && known.contentHash === contentHash) return known.dimensions
  const dimensions = await (asking ?? askDimensions(path))
  knownDimensions.delete(key)
  knownDimensions.set(key, { contentHash, dimensions })
  if (knownDimensions.size > 5000) knownDimensions.delete(knownDimensions.keys().next().value as string)
  return dimensions
}

/** True for the error Dropbox returns when a path is a file but a folder was expected, or vice versa. */
export const isWrongItemKind = (error: unknown) =>
  isHttpError(error) && error.response.status === 409 && /path\/not_(file|folder)/.test(String(error.response.data))

// ---------------------------------------------------------------------------------------------
// Protected routes

const protectedRoutes = siteConfig.protectedRoutes
  .filter((route): route is string => typeof route === 'string')
  .map(route => `${route.toLowerCase().replace(/\/$/, '')}/`)

function getAuthTokenPath(path: string) {
  const cleanPath = `${path.toLowerCase()}/`
  const route = protectedRoutes.find(route => cleanPath.startsWith(route))
  return route ? `${route}.password` : ''
}

export const isProtectedPath = (path: string) => getAuthTokenPath(path) !== ''

const passwordCache = ttlCache<string>(5 * 60 * 1000)

export async function checkAuthRoute(
  cleanPath: string,
  tokenHeader: string,
): Promise<{ code: 200 | 401 | 404 | 500; message: string }> {
  const authTokenPath = getAuthTokenPath(cleanPath)
  if (authTokenPath === '') return { code: 200, message: '' }

  try {
    const password = await passwordCache(authTokenPath, async () =>
      (await contentDownload('files/download', { path: dropboxPath(authTokenPath) })).text(),
    )
    if (!compareHashedToken({ tokenHeader, dotPassword: password })) {
      return { code: 401, message: 'Password required.' }
    }
  } catch (error: unknown) {
    return isHttpError(error) && error.response.status === 404
      ? { code: 404, message: "You didn't set a password." }
      : { code: 500, message: 'Internal server error.' }
  }

  return { code: 200, message: 'Authenticated.' }
}
