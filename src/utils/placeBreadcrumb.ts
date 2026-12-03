/**
 * Where the breadcrumb starts out scrolled. Its start, so every folder above shows and a long name
 * runs on past the end, to be read by scrolling the whole path. If the folders would leave less than
 * a short stretch of the current name in sight (5rem, half the bar, or the whole name if shorter),
 * just far enough to show that much, the start of the path going out of sight to the left.
 *
 * Self-contained, since the page also runs it as an inline script before its first paint (see
 * _document), so a breadcrumb served in the page never jumps.
 */
export function placeBreadcrumb(list: HTMLElement | null) {
  const name = list && list.querySelector<HTMLElement>('[aria-current]')
  if (!list || !name) return
  const start = name.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft
  const shown = Math.min(name.offsetWidth, 80, list.clientWidth / 2)
  list.scrollLeft = Math.max(0, start + shown - list.clientWidth)
}
