import type { ReactNode } from 'react'
import { useI18n } from '../../i18n'
import { rawFileUrl } from '../../utils/driveUrls'
import useFileContent from '../../utils/fetchOnMount'
import { useCurrentPathToken } from '../../utils/useCurrentPathToken'
import FourOhFour from '../FourOhFour'
import Loading from '../Loading'
import { DownloadFooter, LoadingContainer, PreviewContainer } from './Containers'

/**
 * Fetches the current file's text content and owns the error / loading / empty states that every
 * text-based preview shares, handing the loaded content to `children`.
 */
export default function FileContentPreview({
  path,
  version,
  standalone = true,
  footer,
  children,
}: {
  path?: string
  /** The file's content hash. It changes when the file does, so an edited file is fetched afresh. */
  version?: string
  /** When embedded in a listing (e.g. a README), skip the sticky footer. */
  standalone?: boolean
  footer?: (content: string) => ReactNode
  children: (content: string) => ReactNode
}) {
  const { asPath, hashedToken } = useCurrentPathToken()
  const { t } = useI18n()
  const url = rawFileUrl(path ?? asPath, hashedToken, '', true)
  const { response: content, error, validating } = useFileContent(
    version ? `${url}&v=${encodeURIComponent(version)}` : url,
  )

  if (error) {
    return (
      <PreviewContainer>
        <FourOhFour errorMsg={error} />
      </PreviewContainer>
    )
  }

  const loaded = !validating && content !== ''
  return (
    <div>
      {validating ? (
        <LoadingContainer>
          <Loading loadingText={t('Loading file content...')} />
        </LoadingContainer>
      ) : (
        <PreviewContainer>
          {loaded ? children(content) : <FourOhFour errorMsg={t('File is empty.')} />}
        </PreviewContainer>
      )}
      {standalone && <DownloadFooter>{loaded && footer?.(content)}</DownloadFooter>}
    </div>
  )
}
