import type { FC } from 'react'
import type { DriveFile } from '../../types'
import { directFileUrl } from '../../utils/driveUrls'
import { useCurrentPathToken } from '../../utils/useCurrentPathToken'
import { DownloadFooter, PreviewContainer } from './Containers'

const ImagePreview: FC<{ file: DriveFile }> = ({ file }) => {
  const { asPath, hashedToken } = useCurrentPathToken()

  return (
    <>
      <PreviewContainer>
        <img
          className="mx-auto rounded-item"
          src={directFileUrl(file, asPath, hashedToken)}
          alt={file.name}
          decoding="async"
        />
      </PreviewContainer>
      <DownloadFooter />
    </>
  )
}

export default ImagePreview
