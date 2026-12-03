import { SpinnerIcon } from '@videojs/react/icons'

export const Spinner: React.FC<{ className?: string }> = ({ className = 'size-4.5' }) => (
  <SpinnerIcon className={`shrink-0 ${className}`} />
)

/**
 * A quiet one-line status in the middle of a page area: an icon and a short message. Loading and
 * empty states share it, so one gives way to the other in place.
 */
export const StatusMessage: React.FC<{ icon: React.ReactNode; children: React.ReactNode; className?: string }> = ({
  icon,
  children,
  className = '',
}) => (
  <div
    className={`flex items-center justify-center gap-2.5 py-32 text-muted-foreground text-sm ${className}`}
    role="status"
  >
    {icon}
    <span>{children}</span>
  </div>
)

/** `delayed` keeps it out of sight for the first moments, so a short wait shows nothing at all. */
const Loading: React.FC<{ loadingText: string; delayed?: boolean }> = ({ loadingText, delayed = false }) => (
  <StatusMessage icon={<Spinner />} className={delayed ? 'show-after-wait' : ''}>
    {loadingText}
  </StatusMessage>
)

export default Loading
