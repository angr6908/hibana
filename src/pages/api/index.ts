import type { NextApiRequest, NextApiResponse } from 'next'

import { authorizePath, handleCors, sendDriveError } from '../../utils/apiRoute'
import {
  dropboxPath,
  getDimensions,
  getTemporaryLink,
  isWrongItemKind,
  listFolder,
  mediaExtension,
  toDriveItem,
} from '../../utils/dropboxApi'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { raw = false } = req.query
  if (raw && handleCors(req, res)) return

  const authorized = await authorizePath(req, res)
  if (!authorized) return
  const path = dropboxPath(authorized.path)

  try {
    if (raw) {
      res.setHeader('Cache-Control', 'no-cache')
      res.redirect((await getTemporaryLink(path)).link)
      return
    }

    // The whole folder comes back in one response (no `next` page), which keeps Dropbox calls to
    // one per folder view for folders of up to 2000 entries.
    const sendFolder = async () => res.status(200).json({ folder: { value: await listFolder(path) } })
    const sendFile = async () => {
      const linkRequest = getTemporaryLink(path)
      // A photo's or video's dimensions go with it, so the preview can hold its exact space before it loads.
      const dimensionsRequest = mediaExtension.test(path) ? getDimensions(path, linkRequest) : undefined
      const { metadata, link } = await linkRequest
      const dimensions = await dimensionsRequest
      res.status(200).json({ file: { ...toDriveItem(metadata), downloadUrl: link, ...(dimensions && { dimensions }) } })
    }

    // Guess the item kind from the path so the common case costs a single call.
    const looksLikeFile = path !== '' && /\.[^/.]+$/.test(path)
    const [first, fallback] = looksLikeFile ? [sendFile, sendFolder] : [sendFolder, sendFile]
    try {
      await first()
    } catch (error) {
      if (!isWrongItemKind(error)) throw error
      await fallback()
    }
  } catch (error) {
    sendDriveError(res, error)
  }
}
