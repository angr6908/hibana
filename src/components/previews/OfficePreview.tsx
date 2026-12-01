import type { FC } from 'react'
import type { DriveFile } from '../../types'
import { directFileUrl } from '../../utils/driveUrls'
import { getBaseUrl } from '../../utils/getBaseUrl'
import { useCurrentPathToken } from '../../utils/useCurrentPathToken'
import { DownloadFooter } from './Containers'

const OfficePreview: FC<{ file: DriveFile }> = ({ file }) => {
  const { asPath, hashedToken } = useCurrentPathToken()
  const docUrl = encodeURIComponent(directFileUrl(file, asPath, hashedToken, getBaseUrl()))

  return (
    <div>
      <div className="surface scroll-thin overflow-auto sm:rounded-popup" style={{ maxHeight: '90vh' }}>
        <iframe
          src={`https://view.officeapps.live.com/op/embed.aspx?src=${docUrl}`}
          width="100%"
          height="600"
          frameBorder="0"
        />
      </div>
      <DownloadFooter />
    </div>
  )
}

export default OfficePreview
