import { type FC, useCallback, useState } from 'react'
import { useI18n } from '../../i18n'
import type { Dimensions, DriveFile } from '../../types'
import { directFileUrl, fileVersion, thumbnailUrl } from '../../utils/driveUrls'
import { naturalSize, sameShape } from '../../utils/pictureSize'
import { useCurrentPathToken } from '../../utils/useCurrentPathToken'
import Loading from '../Loading'
import { DownloadFooter } from './Containers'

// Dropbox fits the medium thumbnail within 480×320 (or 320×480) and never scales it up. A scaled
// thumbnail always meets one of those bounds, so one that meets neither is the picture at full size.
const isFullSize = ({ width, height }: Dimensions) => ![width, height].some(side => side === 480 || side === 320)

// Photos are shown at screen size, which Dropbox renders as a JPEG of a fraction of the original's
// bytes, served from this site. Other pictures stay original: Dropbox's rendering would drop the
// transparency of PNG and WebP (and is often larger than them), and would stop a GIF animating.
const screenSized = /\.(jpe?g|bmp|tiff?|heic|heif)$/i

/**
 * The picture on its own, at its own size, fitted to the screen, with no box around it. It appears
 * once, at its final size, as soon as something real can be drawn there: the thumbnail (already in
 * the browser after the grid) when the picture's size is known, from Dropbox for photos, or else the
 * picture's own first bytes, which carry its size. Until then only the loading spinner shows. After
 * that nothing on the page moves or changes size: the full picture draws straight over the thumbnail.
 */
const ImageView: FC<{ src: string; original: string; thumbnail: string; alt: string; knownSize?: Dimensions }> = ({
  src,
  original,
  thumbnail,
  alt,
  knownSize,
}) => {
  const { t } = useI18n()
  const [pictureSrc, setPictureSrc] = useState(src)
  const [size, setSize] = useState(knownSize)
  const [thumbnailReady, setThumbnailReady] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const takeThumbnail = useCallback((img: HTMLImageElement) => {
    const thumbnailSize = naturalSize(img)
    if (isFullSize(thumbnailSize)) setSize(current => current ?? thumbnailSize)
    setThumbnailReady(true)
  }, [])
  const thumbnailRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth) takeThumbnail(img)
    },
    [takeThumbnail],
  )

  // The picture's own size is the final word; the browser knows it from the first bytes.
  const pictureRef = useCallback((img: HTMLImageElement | null) => {
    if (!img) return
    const takeSize = () => {
      const real = naturalSize(img)
      // The screen-sized picture is smaller than the original but the same shape, and is shown the same.
      setSize(current => (current && sameShape(current, real) ? current : real))
      setDrawing(true)
    }
    if (img.complete) {
      if (img.naturalWidth) takeSize()
      setLoaded(true)
      return
    }
    let frame = requestAnimationFrame(function check() {
      if (img.naturalWidth > 0) takeSize()
      else if (!img.complete) frame = requestAnimationFrame(check)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const shown = failed || (size && (thumbnailReady || drawing || loaded))

  return (
    <>
      {!shown && <Loading loadingText={t('Loading ...')} delayed />}
      {/* Meanwhile the picture loads out of sight, taking no space. */}
      <div
        className={shown ? 'contents' : 'pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden'}
      >
        <div
          className="relative mx-auto"
          style={
            size && !failed
              ? {
                  aspectRatio: `${size.width} / ${size.height}`,
                  // As wide as the page allows, no wider than the picture, and short enough to fit the screen.
                  width: `min(100%, ${size.width}px, calc(max(16rem, 100dvh - 9rem) * ${size.width / size.height}))`,
                }
              : undefined
          }
        >
          {!loaded && (
            <img
              ref={thumbnailRef}
              className={size ? 'absolute inset-0 size-full rounded-item object-cover' : 'hidden'}
              src={thumbnail}
              alt=""
              aria-hidden="true"
              onLoad={event => takeThumbnail(event.currentTarget)}
            />
          )}
          <img
            key={pictureSrc}
            ref={pictureRef}
            className={failed ? 'mx-auto' : 'absolute inset-0 size-full rounded-item object-contain'}
            src={pictureSrc}
            alt={alt}
            onLoad={event => {
              const real = naturalSize(event.currentTarget)
              setSize(current => current ?? real)
              setLoaded(true)
            }}
            onError={() => {
              // No screen-sized picture: show the original instead.
              if (pictureSrc !== original) return setPictureSrc(original)
              setFailed(true)
              setLoaded(true)
            }}
          />
        </div>
        <DownloadFooter />
      </div>
    </>
  )
}

// Keyed by the picture, so moving to another one starts over.
const ImagePreview: FC<{ file: DriveFile }> = ({ file }) => {
  const { asPath, hashedToken } = useCurrentPathToken()
  const original = directFileUrl(file, asPath, hashedToken)
  const src = screenSized.test(file.name) ? thumbnailUrl(asPath, 'screen', hashedToken, fileVersion(file)) : original
  return (
    <ImageView
      key={src}
      src={src}
      original={original}
      thumbnail={thumbnailUrl(asPath, 'medium', hashedToken, fileVersion(file))}
      alt={file.name}
      knownSize={file.dimensions}
    />
  )
}

export default ImagePreview
