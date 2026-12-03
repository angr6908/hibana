import { Menu } from '@videojs/react'
import { CheckIcon, ChevronIcon } from '@videojs/react/icons'
import { LayoutGrid, LayoutList, type LucideIcon } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'

import { useI18n } from '../i18n'

type LayoutName = 'Grid' | 'List'

const layouts: Array<{ name: LayoutName; icon: LucideIcon }> = [
  { name: 'List', icon: LayoutList },
  { name: 'Grid', icon: LayoutGrid },
]

// The chosen layout lives in localStorage, and on <html> as data-layout, which the page's head sets
// before its first paint (see _document) and the switcher's label follows through CSS.
const storageKey = 'preferredLayout'
const listeners = new Set<() => void>()

const shownLayout = (): LayoutName => (document.documentElement.dataset.layout === 'Grid' ? 'Grid' : 'List')

function show(name: LayoutName) {
  if (name === 'Grid') document.documentElement.dataset.layout = name
  else delete document.documentElement.dataset.layout
  for (const listener of listeners) listener()
}

const isLayoutName = (name: unknown): name is LayoutName => layouts.some(l => l.name === name)

// A layout chosen in another tab.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key !== storageKey) return
    try {
      const name = JSON.parse(event.newValue ?? '{}').name
      show(isLayoutName(name) ? name : 'List')
    } catch {}
  })
}

export const useLayout = () => {
  const [name, setName] = useState<LayoutName>('List')

  // Read after hydration but before the browser paints, as the server can't know it.
  useLayoutEffect(() => {
    const sync = () => setName(shownLayout())
    sync()
    listeners.add(sync)
    return () => {
      listeners.delete(sync)
    }
  }, [])

  const setLayout = (next: string) => {
    if (!isLayoutName(next)) return
    try {
      localStorage.setItem(storageKey, JSON.stringify({ name: next }))
    } catch {}
    show(next)
  }

  return [layouts.find(l => l.name === name) ?? layouts[0], setLayout] as const
}

const SwitchLayout = () => {
  const [layout, setLayout] = useLayout()
  const { t } = useI18n()

  return (
    <Menu.Root side="bottom" align="end">
      <Menu.Trigger className="btn btn-sm gap-1.5 sm:text-muted-foreground" aria-label={t('Layout')}>
        {/* Both, with CSS showing the chosen one, so it is right from the first paint. */}
        {layouts.map(option => (
          <span
            key={option.name}
            className={option.name === 'Grid' ? 'hidden grid-layout:contents' : 'contents grid-layout:hidden'}
          >
            <option.icon className="size-4" />
            <span className="hidden sm:inline">{t(option.name)}</span>
          </span>
        ))}
        <ChevronIcon className="hidden size-3.5 rotate-90 sm:block" />
      </Menu.Trigger>
      <Menu.Popup className="popup surface-popover menu-popup">
        <Menu.Content className="menu-content">
          <Menu.RadioGroup
            value={layout.name}
            onValueChange={setLayout}
            aria-label={t('Layout')}
            className="flex flex-col gap-0.5"
          >
            {layouts.map(option => (
              <Menu.RadioItem key={option.name} value={option.name} className="menu-item">
                <option.icon className="size-4" />
                <span>{t(option.name)}</span>
                <Menu.ItemIndicator checked={option.name === layout.name} className="menu-item-indicator">
                  <CheckIcon className="size-4.5" />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Popup>
    </Menu.Root>
  )
}

export default SwitchLayout
