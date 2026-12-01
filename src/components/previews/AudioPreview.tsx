import { selectPlayback, usePlayer } from '@videojs/react'
import { Audio, AudioPlayer, AudioSkin } from '@videojs/react/audio'
import { I18nProvider as PlayerI18n } from '@videojs/react/i18n'
import { Music } from 'lucide-react'
import { type FC, useEffect, useState } from 'react'

import { useI18n } from '../../i18n'
import type { DriveFile } from '../../types'
import { directFileUrl, fileVersion, thumbnailUrl } from '../../utils/driveUrls'
import { getExtension } from '../../utils/fileType'
import { readOpusCover } from '../../utils/opusCover'
import { useCurrentPathToken } from '../../utils/useCurrentPathToken'
import DownloadButtonGroup from '../DownloadBtnGtoup'
import { Spinner } from '../Loading'
import { MediaHeading } from './Containers'

import '@videojs/react/audio/skin.css'

const Cover: FC<{ src?: string; alt: string; wide: boolean }> = ({ src, alt, wide }) => {
  const playback = usePlayer(selectPlayback)
  const [missing, setMissing] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const fade = 'transition-opacity duration-(--duration-slower)'

  return (
    <div
      className={`surface relative shrink-0 overflow-hidden rounded-popup bg-well ${
        wide ? 'aspect-video w-full max-w-80 sm:h-56 sm:w-auto sm:max-w-none' : 'size-48 sm:size-56'
      }`}
    >
      <div
        className={`absolute inset-0 grid place-items-center text-muted-foreground ${fade} ${loaded ? 'opacity-0' : ''}`}
      >
        <Music className="size-12" />
      </div>
      {src && !missing && (
        <img
          className={`relative size-full object-cover ${fade} ${loaded ? '' : 'opacity-0'}`}
          src={src}
          alt={alt}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setMissing(true)}
        />
      )}
      {playback?.waiting && (
        <div className="absolute inset-0 grid place-items-center bg-backdrop/35 text-white [backdrop-filter:var(--backdrop-filter-indicator)]">
          <Spinner />
        </div>
      )}
    </div>
  )
}

const AudioPreview: FC<{ file: DriveFile }> = ({ file }) => {
  const { asPath, hashedToken } = useCurrentPathToken()
  const { locale } = useI18n()
  const thumbnail = thumbnailUrl(asPath, 'large', hashedToken, fileVersion(file))
  const audioUrl = directFileUrl(file, asPath, hashedToken)
  const isOpus = getExtension(file.name) === 'opus'
  const [embedded, setEmbedded] = useState<{ key: string; src: string }>()

  useEffect(() => {
    if (!isOpus) return
    const controller = new AbortController()
    let objectUrl: string | undefined
    readOpusCover(audioUrl, controller.signal)
      .then(image => {
        if (image) objectUrl = URL.createObjectURL(image)
        setEmbedded({ key: audioUrl, src: objectUrl ?? thumbnail })
      })
      .catch(() => {
        if (!controller.signal.aborted) setEmbedded({ key: audioUrl, src: thumbnail })
      })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [isOpus, audioUrl, thumbnail])

  const coverSrc = isOpus ? (embedded?.key === audioUrl ? embedded.src : undefined) : thumbnail

  return (
    <AudioPlayer title={file.name}>
      <div className="flex flex-col items-center gap-6 px-4 pt-2 pb-6 sm:flex-row sm:gap-8 sm:px-0">
        <Cover key={thumbnail} src={coverSrc} alt={file.name} wide={isOpus} />
        <div className="flex w-full min-w-0 flex-col gap-5 text-center sm:text-left">
          <MediaHeading file={file} className="text-xl sm:text-2xl" />
          <PlayerI18n locale={locale}>
            <AudioSkin className="w-full">
              <Audio src={audioUrl} preload="metadata" />
            </AudioSkin>
          </PlayerI18n>
          <DownloadButtonGroup className="justify-center gap-2 sm:justify-start" />
        </div>
      </div>
    </AudioPlayer>
  )
}

export default AudioPreview
