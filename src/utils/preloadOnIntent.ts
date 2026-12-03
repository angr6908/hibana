import { preloadDrivePath } from './fetchWithSWR'

let timer: ReturnType<typeof setTimeout> | undefined

/**
 * Link handlers that start loading a drive path's data once the pointer rests on the link (briefly,
 * so sweeping across a list loads nothing), or as soon as it is pressed or focused.
 */
export function preloadOnIntent(path: string) {
  const now = () => {
    clearTimeout(timer)
    preloadDrivePath(path)
  }
  return {
    onPointerEnter: () => {
      clearTimeout(timer)
      timer = setTimeout(now, 100)
    },
    onPointerLeave: () => clearTimeout(timer),
    onPointerDown: now,
    onFocus: now,
  }
}
