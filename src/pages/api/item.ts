import type { NextApiRequest, NextApiResponse } from 'next'

import { sendDriveError, setDefaultCacheControl } from '../../utils/apiRoute'
import { type DropboxEntry, rpc } from '../../utils/dropboxApi'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id = '' } = req.query

  setDefaultCacheControl(res)

  if (typeof id !== 'string' || !id.startsWith('id:')) {
    res.status(400).json({ error: 'Invalid item ID.' })
    return
  }

  try {
    const { name, path_display } = await rpc<DropboxEntry>('files/get_metadata', { path: id })
    res.status(200).json({ id, name, path: path_display })
  } catch (error) {
    sendDriveError(res, error)
  }
}
