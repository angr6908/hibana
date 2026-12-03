import { ChevronIcon } from '@videojs/react/icons'
import Link from 'next/link'
import { useLayoutEffect, useRef } from 'react'
import { encodeSegments, type QueryMap } from '../utils/drivePath'
import { placeBreadcrumb } from '../utils/placeBreadcrumb'

const crumbClass = (current: boolean) =>
  `inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 transition-colors ${
    current
      ? 'pointer-events-none font-medium text-foreground'
      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
  }`

/** Every name in full, on one strip that scrolls as a whole; see placeBreadcrumb for where it starts. */
const Breadcrumb: React.FC<{ query?: QueryMap }> = ({ query }) => {
  const path = query?.path
  const listRef = useRef<HTMLOListElement>(null)
  const pathKey = Array.isArray(path) ? path.join('/') : ''

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    placeBreadcrumb(list)
    // A new width for the bar places it afresh.
    const observer = new ResizeObserver(() => placeBreadcrumb(list))
    observer.observe(list)
    return () => observer.disconnect()
  }, [pathKey])

  if (Array.isArray(path)) {
    return (
      <ol
        ref={listRef}
        data-breadcrumb
        className="no-scrollbar scroll-fade-x flex min-w-0 items-center overflow-x-auto text-control"
      >
        {path.map((p, i) => {
          // Each crumb targets a distinct prefix of the path, so its href is a stable unique key
          const href = `/${encodeSegments(path.slice(0, i + 1))}`
          const current = i === path.length - 1
          return (
            <li key={href} className="flex shrink-0 items-center">
              {i > 0 && <ChevronIcon className="size-3.5 text-muted-foreground" />}
              <Link
                href={href}
                passHref
                prefetch={false}
                shallow
                scroll
                className={crumbClass(current)}
                aria-current={current ? 'page' : undefined}
              >
                {p}
              </Link>
            </li>
          )
        })}
      </ol>
    )
  }

  // At the root there is nothing to show: the brand in the navbar already links home.
  return null
}

export default Breadcrumb
