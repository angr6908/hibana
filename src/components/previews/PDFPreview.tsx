import type { DriveFile } from '../../types'
import { directFileUrl } from '../../utils/driveUrls'
import { getBaseUrl } from '../../utils/getBaseUrl'
import { useCurrentPathToken } from '../../utils/useCurrentPathToken'
import { DownloadFooter } from './Containers'

const PDFPreview: React.FC<{ file: DriveFile }> = ({ file }) => {
  const { asPath, hashedToken } = useCurrentPathToken()

  const pdfPath = encodeURIComponent(directFileUrl(file, asPath, hashedToken, getBaseUrl()))
  const url = `https://mozilla.github.io/pdf.js/web/viewer.html?file=${pdfPath}`

  return (
    <div>
      <div className="surface w-full overflow-hidden sm:rounded-popup" style={{ height: '90vh' }}>
        <iframe src={url} frameBorder="0" width="100%" height="100%"></iframe>
      </div>
      <DownloadFooter />
    </div>
  )
}

export default PDFPreview
