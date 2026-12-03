import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream as NodeReadableStream } from 'node:stream/web'
import type { NextApiRequest, NextApiResponse } from 'next'

import { authorizePath, handleCors, sendDriveError } from '../../utils/apiRoute'
import { dropboxPath, getTemporaryLink } from '../../utils/dropboxApi'
import { getStream } from '../../utils/http'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (handleCors(req, res)) return

  const authorized = await authorizePath(req, res)
  if (!authorized) return

  try {
    const { metadata, link } = await getTemporaryLink(dropboxPath(authorized.path), req.query.v)

    const { proxy } = req.query
    if ((proxy === 'true' || proxy === '1') && (metadata.size ?? 0) < 4 << 20) {
      const { headers, data: stream } = await getStream(link)
      // Content sent at an address carrying its own version is the same for good, so browsers and the
      // CDN keep it and a page opened again reads it straight from the browser. (Only content: a
      // redirect points at a link that expires.)
      const versioned = !!metadata.content_hash && req.query.v === metadata.content_hash
      const cacheControl =
        versioned && res.getHeader('Cache-Control') !== 'no-cache'
          ? 'public, max-age=31536000, s-maxage=31536000, immutable'
          : String(res.getHeader('Cache-Control'))
      res.writeHead(200, { ...Object.fromEntries(headers), 'Cache-Control': cacheControl })
      await pipeline(Readable.fromWeb(stream as NodeReadableStream), res).catch(() => {})
      return
    }

    res.redirect(link)
  } catch (error) {
    sendDriveError(res, error)
  }
}
