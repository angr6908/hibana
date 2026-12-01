import { Geist } from 'next/font/google'

// The brand name "hibana" is always set in Geist, independent of the site's configurable fonts.
export const brandFont = Geist({ subsets: ['latin'], weight: '500', variable: '--font-brand' })
