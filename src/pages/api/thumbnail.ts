import type { NextApiRequest, NextApiResponse } from 'next'

import { authorizePath, sendDriveError } from '../../utils/apiRoute'
import { contentDownload, dropboxPath } from '../../utils/dropboxApi'

// `screen` is the picture at a size that stays sharp anywhere the preview shows it, a fraction of
// the original's bytes.
const sizes = { small: 'w128h128', medium: 'w480h320', large: 'w1024h768', screen: 'w2048h1536' } as const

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
    // Thumbnails are cheap to keep and costly to re-fetch, so let browsers and the CDN hold them. An
    // address carrying the file's version always means the same picture, so it is kept for good and
    // never asked for again. One without (the poster a page's head requests before it knows the
    // version) is kept only by this browser and only briefly, so a replaced file never shows an old one.
    if (res.getHeader('Cache-Control') !== 'no-cache') {
      const versioned = typeof req.query.v === 'string' && req.query.v !== ''
      res.setHeader(
        'Cache-Control',
        versioned ? 'public, max-age=31536000, s-maxage=31536000, immutable' : 'private, max-age=30',
      )
    }
    res.setHeader('Content-Type', 'image/jpeg')
    res.status(200).send(Buffer.from(await thumbnail.arrayBuffer()))
  } catch (error) {
    sendDriveError(res, error)
  }
}
