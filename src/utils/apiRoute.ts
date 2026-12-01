import type { NextApiRequest, NextApiResponse } from 'next'

import apiConfig from './apiConfig'
import { normalizePath } from './drivePath'
import { checkAuthRoute, isPasswordFile } from './dropboxApi'

/** The shared cache policy for API responses that aren't protected or freshly fetched. */
export function setDefaultCacheControl(res: NextApiResponse) {
  if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', apiConfig.cacheControlHeader)
}

export async function authorizePath(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<{ path: string } | null> {
  const { path = '/', token } = req.query
  if (typeof path !== 'string') {
    res.status(400).json({ error: 'Path query invalid.' })
    return null
  }

  const cleanPath = normalizePath(path)
  // Answered like any missing path, before the password check, so it doesn't reveal the file exists.
  if (isPasswordFile(cleanPath)) {
    res.status(404).json({ error: 'path/not_found/' })
    return null
  }
  const protectedToken = req.headers['hibana-token'] ?? token
  const { code, message } = await checkAuthRoute(cleanPath, typeof protectedToken === 'string' ? protectedToken : '')
  if (code !== 200) {
    res.status(code).json({ error: message })
    return null
  }

  res.setHeader('Cache-Control', message ? 'no-cache' : apiConfig.cacheControlHeader)
  return { path: cleanPath }
}

export function sendDriveError(res: NextApiResponse, error: any) {
  res.status(error?.response?.status ?? 500).json({ error: error?.response?.data ?? 'Internal server error.' })
}

/**
 * Native CORS headers for the transparent API proxy routes (replaces the `cors`
 * package). Handles preflight (`OPTIONS`) and mirrors the request origin.
 */
export function handleCors(req: NextApiRequest, res: NextApiResponse): boolean {
  const origin = req.headers.origin
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] ?? '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE')
  res.setHeader('Access-Control-Max-Age', '1728000')

  if (req.method !== 'OPTIONS') return false
  res.status(204).end()
  return true
}
