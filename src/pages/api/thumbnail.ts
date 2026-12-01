import type { NextApiRequest, NextApiResponse } from 'next'

import { authorizePath, sendDriveError } from '../../utils/apiRoute'
import { contentDownload, dropboxPath } from '../../utils/dropboxApi'

const sizes = { small: 'w128h128', medium: 'w480h320', large: 'w1024h768' } as const

// Dropbox renders thumbnails for images, videos and PDFs; anything else (audio covers, documents)
// is answered locally so it doesn't spend an API call on a guaranteed failure.
const thumbnailable =
  /\.(jpe?g|png|gif|webp|bmp|tiff?|ppm|heic|heif|mp4|m4v|mov|webm|mkv|avi|wmv|flv|3gp|mpe?g|mts|m2ts|pdf)$/i

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { size = 'medium' } = req.query
  if (typeof size !== 'string' || !(size in sizes)) {
    res.status(400).json({ error: 'Invalid size' })
    return
  }

  const authorized = await authorizePath(req, res)
  if (!authorized) return

  if (!thumbnailable.test(authorized.path)) {
    res.setHeader('Cache-Control', 'public, max-age=3600')
    res.status(404).json({ error: "The item doesn't have a valid thumbnail." })
    return
  }

  try {
    const thumbnail = await contentDownload('files/get_thumbnail_v2', {
      resource: { '.tag': 'path', path: dropboxPath(authorized.path) },
      size: sizes[size as keyof typeof sizes],
      mode: 'bestfit',
      format: 'jpeg',
    })
    // Thumbnails are cheap to keep and costly to re-fetch, so let browsers and the CDN hold them.
    if (res.getHeader('Cache-Control') !== 'no-cache') {
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800')
    }
    res.setHeader('Content-Type', 'image/jpeg')
    res.status(200).send(Buffer.from(await thumbnail.arrayBuffer()))
  } catch (error) {
    sendDriveError(res, error)
  }
}
