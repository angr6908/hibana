import type { Config } from 'tailwindcss'
import defaultTheme from 'tailwindcss/defaultTheme'

// Inter and Fira Mono are served from the site itself (see src/utils/siteFonts.ts). Any other font
// named here is loaded from the GOOGLE_FONT_LINKS stylesheet.
const siteFont = (custom: string | undefined, builtIn: string, variable: string) =>
  custom && custom !== builtIn ? `"${custom}"` : `var(${variable}, "${builtIn}")`

export default {
  theme: {
    extend: {
      fontFamily: {
        sans: [
          siteFont(process.env.GOOGLE_FONT_SANS, 'Inter', '--font-site-sans'),
          '"Noto Sans SC"',
          ...defaultTheme.fontFamily.sans,
        ],
        mono: [siteFont(process.env.GOOGLE_FONT_MONO, 'Fira Mono', '--font-site-mono'), ...defaultTheme.fontFamily.mono],
      },
    },
  },
} satisfies Config
