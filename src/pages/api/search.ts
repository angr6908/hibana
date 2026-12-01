import type { NextApiRequest, NextApiResponse } from 'next'

import { sendDriveError, setDefaultCacheControl } from '../../utils/apiRoute'
import { encodeSegments } from '../../utils/drivePath'
import { basePath, type DropboxEntry, isPasswordFile, isProtectedPath, rpc } from '../../utils/dropboxApi'
import siteConfig from '../../utils/siteConfig'

const lowerBasePath = basePath.toLowerCase()

/** Dropbox path -> app path, or null when it's outside the base directory. */
function appPath(entry: DropboxEntry): string | null {
  const display = entry.path_display ?? ''
  const lower = entry.path_lower ?? display.toLowerCase()
  if (!lowerBasePath) return display
  return lower.startsWith(`${lowerBasePath}/`) ? display.slice(basePath.length) : null
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { q } = req.query

  setDefaultCacheControl(res)

  const searchQuery = typeof q === 'string' ? q.trim() : ''
  if (!searchQuery) {
    res.status(200).json([])
    return
  }

  try {
    // One call: a single page of up to MAX_ITEMS results, scoped to the base directory.
    const data = await rpc<{ matches: Array<{ metadata?: { metadata?: DropboxEntry } }> }>('files/search_v2', {
      query: searchQuery.slice(0, 1000),
      options: {
        ...(basePath ? { path: basePath } : {}),
        max_results: Math.min(Math.max(siteConfig.maxItems, 1), 1000),
        file_status: 'active',
      },
      match_field_options: { include_highlights: false },
    })

    const items = data.matches.flatMap(({ metadata }) => {
      const entry = metadata?.metadata
      if (!entry || entry['.tag'] === 'deleted') return []
      const path = appPath(entry)
      if (path === null || isProtectedPath(path) || isPasswordFile(path)) return []
      return [
        {
          id: entry.id,
          name: entry.name,
          path: encodeSegments(path.split('/')),
          ...(entry['.tag'] === 'folder' ? { folder: {} } : { file: {} }),
        },
      ]
    })
    res.status(200).json(items)
  } catch (error) {
    sendDriveError(res, error)
  }
}
