import type { IconDefinition } from '@fortawesome/free-brands-svg-icons'
import { Link as LinkIcon, LogOut, Mail, Search } from 'lucide-react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
// Type-only import — erased at compile time, so the server-only icon set is not bundled here.
import type { BrandIcons } from '../utils/brandIcons'

import { useI18n } from '../i18n'

import { brandFont } from '../utils/siteFonts'
import { getPublicRuntimeConfig } from '../utils/publicRuntimeConfig'
import Breadcrumb from './Breadcrumb'
import SwitchLang from './SwitchLang'
import SwitchLayout from './SwitchLayout'
import Tip from './Tip'

const ClearTokensDialog = dynamic(() => import('./ClearTokensDialog'), { ssr: false })
const SearchModal = dynamic(() => import('./SearchModal'), { ssr: false })

const BrandIcon = ({ icon }: { icon?: IconDefinition }) => {
  if (!icon) return <LinkIcon />
  const [width, height, , , path] = icon.icon
  return (
    <svg className="size-4.5" viewBox={`0 0 ${width} ${height}`} fill="currentColor" aria-hidden="true">
      {(Array.isArray(path) ? path : [path]).map(d => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

// `drive` adds the folder breadcrumb and the List/Grid switcher (only meaningful on drive pages).
const Navbar = ({ brandIcons = {}, drive = false }: { brandIcons?: BrandIcons; drive?: boolean }) => {
  const router = useRouter()
  const { t } = useI18n()
  const siteConfig = getPublicRuntimeConfig()
  const protectedRoutes = siteConfig.protectedRoutes
  const inFolder = drive && Array.isArray(router.query.path) && router.query.path.length > 0

  const [tokenPresent, setTokenPresent] = useState(false)
  const [tokenDialogOpen, setTokenDialogOpen] = useState<boolean>()
  const [searchOpen, setSearchOpen] = useState<boolean>()
  const openSearchBox = useCallback(() => setSearchOpen(true), [])

  // Fetch the search dialog's code once the page is idle, so the first open doesn't wait on it.
  useEffect(() => {
    const preload = () => void import('./SearchModal')
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(preload, { timeout: 2000 })
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(preload, 200)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => {
    const handleSearchHotkey = (event: KeyboardEvent) => {
      const modifierPressed = document.documentElement.hasAttribute('data-mac') ? event.metaKey : event.ctrlKey
      if (!modifierPressed || event.key.toLowerCase() !== 'k') return

      event.preventDefault()
      openSearchBox()
    }

    window.addEventListener('keydown', handleSearchHotkey)
    return () => window.removeEventListener('keydown', handleSearchHotkey)
  }, [openSearchBox])

  useEffect(() => {
    setTokenPresent(protectedRoutes.some(r => Object.hasOwn(localStorage, r)))
  }, [protectedRoutes])

  const clearTokens = () => {
    setTokenDialogOpen(false)
    protectedRoutes.forEach(r => {
      localStorage.removeItem(r)
    })
    toast.success(t('Cleared all tokens'))
    setTimeout(() => {
      router.reload()
    }, 1000)
  }

  return (
    <header className="surface-bar fixed inset-x-0 top-0 z-40">
      {searchOpen !== undefined && <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />}

      <nav className="mx-auto flex h-14 w-full max-w-5xl items-center gap-1 px-3 sm:px-4">
        <Link
          href="/"
          passHref
          prefetch={false}
          shallow
          scroll
          className={`flex items-center gap-2.5 pr-2 transition-opacity duration-(--duration-base) hover:opacity-70 ${inFolder ? 'shrink-0' : 'mr-auto min-w-0'}`}
        >
          <Image className="shrink-0" src={siteConfig.icon} alt="icon" width="24" height="24" priority />
          <span className={`${brandFont.className} truncate text-[0.9375rem] tracking-[0.01em]`}>{siteConfig.title}</span>
        </Link>

        {/* The breadcrumb comes first: the search box takes the room it leaves, shrinking for a long
            path down to its icon and label, and past that the path scrolls. */}
        {inFolder && (
          <div className="mr-auto flex min-w-0 items-center">
            <span className="select-none text-muted-foreground/50" aria-hidden="true">
              /
            </span>
            <Breadcrumb query={router.query} />
          </div>
        )}

        <button
          type="button"
          className="@container btn btn-icon sm:mr-1 sm:w-auto sm:min-w-28 sm:max-w-64 sm:flex-1 sm:justify-start sm:bg-accent sm:px-3 sm:font-normal sm:text-muted-foreground sm:hover:bg-muted"
          aria-label={t('Search')}
          onClick={openSearchBox}
        >
          <Search className="size-4.5 sm:size-4" />
          <span className="hidden truncate sm:inline">{t('Search ...')}</span>
          <span className="ml-auto hidden items-center gap-1 md:@min-[12rem]:flex">
            <kbd className="kbd">
              <span className="mac:hidden">Ctrl</span>
              <span className="hidden mac:inline">⌘</span>
            </kbd>
            <kbd className="kbd">K</kbd>
          </span>
        </button>

        {siteConfig.links.map(l => (
          <Tip key={l.name} label={l.name} side="bottom">
            <a href={l.link} target="_blank" rel="noopener noreferrer" className="btn btn-icon" aria-label={l.name}>
              <BrandIcon icon={brandIcons[l.name.toLowerCase()]} />
            </a>
          </Tip>
        ))}

        {siteConfig.email && (
          <Tip label={t('Email')} side="bottom">
            <a href={siteConfig.email} className="btn btn-icon" aria-label={t('Email')}>
              <Mail />
            </a>
          </Tip>
        )}

        {drive && <SwitchLayout />}

        <SwitchLang />

        {tokenPresent && (
          <Tip label={t('Logout')} side="bottom">
            <button
              type="button"
              className="btn btn-icon"
              aria-label={t('Logout')}
              onClick={() => setTokenDialogOpen(true)}
            >
              <LogOut />
            </button>
          </Tip>
        )}
      </nav>

      {tokenDialogOpen !== undefined && (
        <ClearTokensDialog
          isOpen={tokenDialogOpen}
          onClose={() => setTokenDialogOpen(false)}
          onClear={clearTokens}
          protectedRoutes={protectedRoutes}
        />
      )}
    </header>
  )
}

export default Navbar
