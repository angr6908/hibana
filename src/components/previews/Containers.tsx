import type React from 'react'
import type { DriveFile } from '../../types'
import { formatFileSummary } from '../../utils/fileDetails'
import { stripExtension } from '../../utils/fileType'
import DownloadButtonGroup from '../DownloadBtnGtoup'

export function PreviewContainer({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`surface p-3 sm:rounded-popup sm:p-4 ${className}`}>{children}</div>
}

/** A loading card that stays out of sight for the first moments, so a short wait shows nothing at all. */
export function LoadingContainer({ children }: { children: React.ReactNode }) {
  return <PreviewContainer className="show-after-wait">{children}</PreviewContainer>
}

/** The standard sticky footer every preview ends with; extra buttons render inside the button group. */
export function DownloadFooter({ children }: { children?: React.ReactNode }) {
  return (
    <div className="pointer-events-none sticky bottom-3 z-10 mt-3 flex justify-center px-2 *:pointer-events-auto">
      <DownloadButtonGroup>{children}</DownloadButtonGroup>
    </div>
  )
}

export function MediaHeading({ file, detail, className }: { file: DriveFile; detail?: string; className: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className={`break-words font-semibold ${className}`}>{stripExtension(file.name)}</h1>
      <p className="text-control text-muted-foreground tabular-nums">{formatFileSummary(file, detail)}</p>
    </div>
  )
}
