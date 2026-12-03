import dynamic from 'next/dynamic'
import { FolderOpen } from 'lucide-react'
import { useRouter } from 'next/router'
import { type FC, type ReactElement, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useI18n } from '../i18n'
import type { DriveFile, DriveItem } from '../types'
import { basename, getItemPath, type QueryMap, queryToPath } from '../utils/drivePath'
import { fileVersion, rawFileUrl } from '../utils/driveUrls'
import { useProtectedSWR } from '../utils/fetchWithSWR'
import { type FileCategory, getFileCategory } from '../utils/fileType'
import { getStoredToken } from '../utils/protectedRouteHandler'
import Auth from './Auth'
import { isSelectableFile, type SelectionState } from './FolderControls'
import FolderGridLayout from './FolderGridLayout'
import FolderListLayout from './FolderListLayout'
import FourOhFour from './FourOhFour'
import Loading, { StatusMessage } from './Loading'
import {
  DownloadingToast,
  downloadMultipleFiles,
  downloadTreelikeMultipleFiles,
  downloadUrl,
  traverseFolder,
} from './MultiFileDownloader'
import { PreviewContainer } from './previews/Containers'
import { useLayout } from './SwitchLayout'

const PreviewLoading = () => {
  const { t } = useI18n()
  return (
    <PreviewContainer>
      <Loading loadingText={t('Loading ...')} />
    </PreviewContainer>
  )
}

// A picture shows with no box around it, so it loads with none: just the spinner, where it will appear.
const PictureLoading = () => {
  const { t } = useI18n()
  return <Loading loadingText={t('Loading ...')} delayed />
}

const ImagePreview = dynamic(() => import('./previews/ImagePreview'), { loading: PictureLoading })
const TextPreview = dynamic(() => import('./previews/TextPreview'), { loading: PreviewLoading })
const CodePreview = dynamic(() => import('./previews/CodePreview'), { loading: PreviewLoading })
const MarkdownPreview = dynamic(() => import('./previews/MarkdownPreview'), { loading: PreviewLoading })
const OfficePreview = dynamic(() => import('./previews/OfficePreview'), { loading: PreviewLoading })
const AudioPreview = dynamic(() => import('./previews/AudioPreview'), { loading: PreviewLoading })
const VideoPreview = dynamic(() => import('./previews/VideoPreview'), { loading: PreviewLoading })
const PDFPreview = dynamic(() => import('./previews/PDFPreview'), { loading: PreviewLoading })
const URLPreview = dynamic(() => import('./previews/URLPreview'), { loading: PreviewLoading })
const DefaultPreview = dynamic(() => import('./previews/DefaultPreview'), { loading: PreviewLoading })
const EPUBPreview = dynamic(() => import('./previews/EPUBPreview'), { loading: PreviewLoading, ssr: false })

// Each preview's code, so it can start downloading as soon as the address is known, alongside the
// file's info, instead of after it. Same modules as above, so the download is shared.
const previewCode: Partial<Record<FileCategory, () => Promise<unknown>>> = {
  image: () => import('./previews/ImagePreview'),
  text: () => import('./previews/TextPreview'),
  code: () => import('./previews/CodePreview'),
  markdown: () => import('./previews/MarkdownPreview'),
  video: () => import('./previews/VideoPreview'),
  audio: () => import('./previews/AudioPreview'),
  pdf: () => import('./previews/PDFPreview'),
  office: () => import('./previews/OfficePreview'),
  epub: () => import('./previews/EPUBPreview'),
  url: () => import('./previews/URLPreview'),
}

type PreviewRenderer = (file: DriveFile, path: string) => ReactElement

const previewRenderers: Partial<Record<FileCategory, PreviewRenderer>> = {
  image: file => <ImagePreview file={file} />,
  text: file => <TextPreview version={fileVersion(file)} />,
  code: file => <CodePreview file={file} />,
  markdown: (file, path) => <MarkdownPreview file={file} path={path} />,
  video: file => <VideoPreview file={file} />,
  audio: file => <AudioPreview file={file} />,
  pdf: file => <PDFPreview file={file} />,
  office: file => <OfficePreview file={file} />,
  epub: file => <EPUBPreview file={file} />,
  url: file => <URLPreview version={fileVersion(file)} />,
}

const renderFilePreview = (file: DriveFile, path: string) => {
  const category = getFileCategory(file.name)
  const render = category && previewRenderers[category]
  return render ? render(file, path) : <DefaultPreview file={file} />
}

const getSelectionState = (files: DriveItem[], selected: Record<string, boolean>): SelectionState => {
  const hasSelected = files.some(file => selected[file.id])
  const hasUnselected = files.some(file => !selected[file.id])

  return hasSelected && hasUnselected ? 1 : hasSelected ? 2 : 0
}

const FileListing: FC<{ query?: QueryMap }> = ({ query }) => {
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [totalGenerating, setTotalGenerating] = useState(false)
  const [folderGenerating, setFolderGenerating] = useState<Record<string, boolean>>({})

  const router = useRouter()
  const { t } = useI18n()
  const [layout] = useLayout()

  const path = queryToPath(query)

  const { data, error, hashedToken } = useProtectedSWR(path)

  useEffect(() => {
    const category = getFileCategory(basename(path))
    if (category) void previewCode[category]?.()
  }, [path])

  const folderView = useMemo(() => {
    if (!data?.folder) return null

    const folderChildren = data.folder.value

    return {
      folderChildren,
      files: folderChildren.filter(isSelectableFile),
      readmeFile: folderChildren.find(c => c.name.toLowerCase() === 'readme.md'),
    }
  }, [data])

  if (error) {
    return (
      <PreviewContainer>
        {error.status === 401 ? <Auth redirect={path} /> : <FourOhFour errorMsg={JSON.stringify(error.message)} />}
      </PreviewContainer>
    )
  }
  if (!data) {
    if (getFileCategory(basename(path)) === 'image') return <PictureLoading />
    return (
      <PreviewContainer>
        <Loading loadingText={t('Loading ...')} />
      </PreviewContainer>
    )
  }

  if (folderView) {
    const { folderChildren, files, readmeFile } = folderView

    // Same card and line as the loading state, so the one simply turns into the other. Nothing to
    // list, select or download, so no header and no actions.
    if (folderChildren.length === 0) {
      return (
        <PreviewContainer>
          <StatusMessage icon={<FolderOpen className="size-4.5 shrink-0" />}>
            {t('This folder is empty.')}
          </StatusMessage>
        </PreviewContainer>
      )
    }
    const totalSelected = getSelectionState(files, selected)
    const selectedFiles = files.filter(c => selected[c.id])

    const toggleItemSelected = (id: string) => {
      const nextSelected = { ...selected }
      if (nextSelected[id]) {
        delete nextSelected[id]
      } else {
        nextSelected[id] = true
      }
      setSelected(nextSelected)
    }

    const toggleTotalSelected = () => {
      setSelected(totalSelected === 2 ? {} : Object.fromEntries(files.map(c => [c.id, true])))
    }

    const handleSelectedDownload = () => {
      const folderName = basename(path)
      const folder = folderName ? decodeURIComponent(folderName) : undefined
      const downloads = selectedFiles.map(c => ({
        name: c.name,
        url: rawFileUrl(getItemPath(path, c.name), hashedToken),
      }))

      if (downloads.length === 1) {
        downloadUrl(downloads[0].url)
      } else if (downloads.length > 1) {
        const toastId = toast.loading(<DownloadingToast router={router} />)
        setTotalGenerating(true)
        downloadMultipleFiles({ toastId, router, files: downloads, folder })
          .then(() => {
            toast.success(t('Finished downloading selected files.'), {
              id: toastId,
            })
          })
          .catch(() => {
            toast.error(t('Failed to download selected files.'), { id: toastId })
          })
          .finally(() => setTotalGenerating(false))
      }
    }

    const handleSelectedPermalink = (baseUrl: string) =>
      selectedFiles.map(c => rawFileUrl(getItemPath(path, c.name), hashedToken, baseUrl)).join('\n')

    const handleFolderDownload = (path: string, id: string, name?: string) => () => {
      const files = (async function* () {
        for await (const { name: childName, path: p, isFolder, error } of traverseFolder(path)) {
          if (error) {
            toast.error(
              t('Failed to download folder {{path}}: {{status}} {{message}} Skipped it to continue.', {
                path: p,
                status: error.status,
                message: error.message,
              }),
            )
            continue
          }
          yield { name: childName, url: rawFileUrl(p, getStoredToken(p)), path: p, isFolder }
        }
      })()

      setFolderGenerating(folderGenerating => ({ ...folderGenerating, [id]: true }))
      const toastId = toast.loading(<DownloadingToast router={router} />)

      downloadTreelikeMultipleFiles({
        toastId,
        router,
        files,
        basePath: path,
        folder: name,
      })
        .then(() => {
          toast.success(t('Finished downloading folder.'), { id: toastId })
        })
        .catch(() => {
          toast.error(t('Failed to download folder.'), { id: toastId })
        })
        .finally(() => setFolderGenerating(folderGenerating => ({ ...folderGenerating, [id]: false })))
    }

    const folderProps = {
      path,
      hashedToken,
      folderChildren,
      selected,
      toggleItemSelected,
      totalSelected,
      toggleTotalSelected,
      totalGenerating,
      handleSelectedDownload,
      folderGenerating,
      handleSelectedPermalink,
      handleFolderDownload,
    }

    return (
      <>
        {layout.name === 'Grid' ? <FolderGridLayout {...folderProps} /> : <FolderListLayout {...folderProps} />}

        {readmeFile && (
          <div className="mt-4">
            <MarkdownPreview file={readmeFile} path={path} standalone={false} />
          </div>
        )}
      </>
    )
  }

  if (data.file) return renderFilePreview(data.file, path)

  return (
    <PreviewContainer>
      <FourOhFour errorMsg={t('Cannot preview {{path}}', { path })} />
    </PreviewContainer>
  )
}
export default FileListing
