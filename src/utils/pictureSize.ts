import type { Dimensions } from '../types'

export const naturalSize = (img: HTMLImageElement): Dimensions => ({
  width: img.naturalWidth,
  height: img.naturalHeight,
})

export const sameShape = (a: Dimensions, b: Dimensions) => Math.abs(a.width / a.height - b.width / b.height) < 0.01

// Pictures this page has already drawn, by the address they were shown with, and their sizes. A later
// view of the same picture knows from this that the browser has it, and how big it is, without
// asking for it again.
const drawn = new Map<string, Dimensions>()

export function rememberDrawn(img: HTMLImageElement) {
  const src = img.getAttribute('src')
  if (!src || !img.naturalWidth) return
  drawn.delete(src)
  drawn.set(src, naturalSize(img))
  if (drawn.size > 2000) drawn.delete(drawn.keys().next().value as string)
}

export const drawnSize = (src: string): Dimensions | undefined => drawn.get(src)
