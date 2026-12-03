import { Fira_Mono, Geist, Inter } from 'next/font/google'

// The site's default fonts, served from the site itself: downloaded at build time and loaded with the
// page's own styles, so nothing waits on another server. Inter is preloaded and stood in for by a
// fallback of the same measurements, so text never moves when it arrives. Fira Mono only shows in
// code, so it loads when used. Its variable names Fira Mono alone: Next's stand-in for it is a resized
// Arial, which would set code in a proportional font meanwhile, so the system's monospace font stands
// in instead. A font named in GOOGLE_FONT_SANS or GOOGLE_FONT_MONO replaces its one (see
// tailwind.config.ts).
const sans = Inter({ subsets: ['latin'], display: 'swap' })
const mono = Fira_Mono({ subsets: ['latin'], weight: '400', display: 'swap', preload: false })

// The brand name "hibana" is always set in Geist, independent of the site's configurable fonts. It is
// here with the others because Next.js preloads only the fonts the app shell (_app) loads: one loaded
// by a page alone is drawn in a stand-in font for its first frames, then switches.
export const brandFont = Geist({ subsets: ['latin'], weight: '500', variable: '--font-brand' })

export const siteFontVariables = `:root{--font-site-sans:${sans.style.fontFamily};--font-site-mono:${mono.style.fontFamily.split(',')[0]}}`
