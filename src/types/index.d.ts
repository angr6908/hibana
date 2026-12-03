// API response object for /api/?path=<path_to_file_or_folder>: either a file or a whole folder.
export type DriveResponse = { file?: DriveFile; folder?: DriveFolder }
// A folder listing returned by /api. This contains the parameter 'value', which is an array of items
// inside the folder. The items may also be either files or folders.
export type DriveFolder = {
  value: DriveItem[]
}
// The fields every drive item carries, whether it arrived as a folder child or as a file response.
// Helpers that work on both (icons, preview kind, path building) should accept this.
export type DriveItem = {
  id: string
  name: string
  size: number
  lastModifiedDateTime: string
  file?: { mimeType?: string; hashes?: { contentHash?: string } }
  folder?: { childCount?: number }
}
// A file returned by /api. This object may contain 'video' if the file is a video.
/** A picture's or video's size in pixels. */
export type Dimensions = { width: number; height: number }

export type DriveFile = DriveItem & {
  downloadUrl?: string
  /** For photos and videos: their size, when Dropbox reports it. */
  dimensions?: Dimensions
  file: { mimeType?: string; hashes?: { contentHash?: string } }
}
// API response object for /api/search/?q=<query>. Likewise, this array of items may also contain either files or folders.
export type SearchResult = Array<{
  id: string
  name: string
  file?: DriveFile
  folder?: DriveFolder
  path: string
}>
