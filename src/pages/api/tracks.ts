import type { NextApiRequest, NextApiResponse } from 'next'

import { authorizePath, sendDriveError } from '../../utils/apiRoute'
import { dropboxPath, getTemporaryLink } from '../../utils/dropboxApi'
import { probeMp4 } from '../../utils/mp4'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const authorized = await authorizePath(req, res)
  if (!authorized) return

  try {
    const { link } = await getTemporaryLink(dropboxPath(authorized.path), req.query.v)
    const probe = await probeMp4(link).catch(() => null)
    if (req.query.v && probe && res.getHeader('Cache-Control') !== 'no-cache') {
      res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable')
    }
    res.status(200).json(probe ?? { tracks: [] })
  } catch (error) {
    sendDriveError(res, error)
  }
}
