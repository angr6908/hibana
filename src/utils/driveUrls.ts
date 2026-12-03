import type { DriveFile, DriveItem } from '../types'

/** The file's content hash. It changes whenever the file does, so URLs that carry it never go stale. */
export const fileVersion = (item: DriveItem): string | undefined => item.file?.hashes?.contentHash

type ThumbnailSize = 'screen' | 'large' | 'medium' | 'small'

function appendProtectedToken(url: string, token?: string | null): string {
  return token ? `${url}${url.includes('?') ? '&' : '?'}token=${token}` : url
}

export function driveListUrl(path: string): string {
  return `/api/?path=${path}`
}

export function rawFileUrl(path: string, token?: string | null, baseUrl = '', proxy = false): string {
  return appendProtectedToken(`${baseUrl}/api/raw/?path=${path}${proxy ? '&proxy=true' : ''}`, token)
}

export function tracksUrl(path: string, token?: string | null, version?: string): string {
  return appendProtectedToken(`/api/tracks/?path=${path}${version ? `&v=${encodeURIComponent(version)}` : ''}`, token)
}

export function thumbnailUrl(path: string, size: ThumbnailSize, token?: string | null, version?: string): string {
  return appendProtectedToken(
    `/api/thumbnail/?path=${path}&size=${size}${version ? `&v=${encodeURIComponent(version)}` : ''}`,
    token,
  )
}

export function directFileUrl(file: DriveFile, fallbackPath: string, token?: string | null, baseUrl = ''): string {
  return file.downloadUrl ?? rawFileUrl(fallbackPath, token, baseUrl)
}
