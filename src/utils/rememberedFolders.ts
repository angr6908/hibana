import { useEffect, useLayoutEffect, useState } from 'react'

import type { DriveResponse } from '../types'

/**
 * The last listing of each folder this browser opened, kept across visits, so a folder opened again
 * shows at once while its fresh listing loads, and then simply becomes that. Folders only: a file's
 * data carries a download link that expires. Unprotected folders only: a protected folder's listing
 * is never written to disk.
 */
const prefix = 'hibana-folder:'
const indexKey = 'hibana-folders'
const maxFolders = 30
// A listing this long (thousands of items) is left out rather than crowd out the rest.
const maxLength = 200_000

const readIndex = (): string[] => {
  try {
    const index = JSON.parse(localStorage.getItem(indexKey) ?? '[]')
    return Array.isArray(index) ? index : []
  } catch {
    return []
  }
}

function recall(url: string): DriveResponse | undefined {
  try {
    const stored = localStorage.getItem(prefix + url)
    return stored ? (JSON.parse(stored) as DriveResponse) : undefined
  } catch {
    return undefined
  }
}

function remember(url: string, listing: DriveResponse) {
  try {
    const value = JSON.stringify(listing)
    // Most recent last; the oldest go first when there are too many, or no room for this one.
    const index = readIndex().filter(known => known !== url)
    if (value.length > maxLength) {
      localStorage.removeItem(prefix + url)
      localStorage.setItem(indexKey, JSON.stringify(index))
      return
    }
    index.push(url)
    while (index.length > maxFolders) localStorage.removeItem(prefix + index.shift())
    for (;;) {
      try {
        localStorage.setItem(prefix + url, value)
        break
      } catch {
        if (index.length <= 1) return
        localStorage.removeItem(prefix + index.shift())
      }
    }
    localStorage.setItem(indexKey, JSON.stringify(index))
  } catch {
    // Storage may be off or full; the folder simply loads as it would without it.
  }
}

/**
 * The remembered listing at `url` (null for a protected folder), and keeps `fresh` as the one to
 * remember. It is read after hydration but before the browser paints, as the server can't know it.
 */
export function useRememberedFolder(url: string | null, fresh: DriveResponse | undefined) {
  const [remembered, setRemembered] = useState<{ url: string; listing?: DriveResponse }>()

  useLayoutEffect(() => {
    if (url) setRemembered({ url, listing: recall(url) })
  }, [url])

  useEffect(() => {
    if (url && fresh?.folder) remember(url, fresh)
  }, [url, fresh])

  return url && remembered?.url === url ? remembered.listing : undefined
}
