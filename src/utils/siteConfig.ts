import { getEnv, parseJsonEnv, parseNumberEnv } from './env'

export type PublicSiteLink = { name: string; link: string }

export type PublicRuntimeConfig = {
  icon: string
  title: string
  baseDirectory: string
  maxItems: number
  googleFontLinks: string[]
  footer: string
  protectedRoutes: string[]
  email: string
  links: PublicSiteLink[]
  datetimeFormat: string
}

const builtInFontsLink = 'https://fonts.googleapis.com/css2?family=Fira+Mono&family=Inter:wght@400..700&display=swap'

const siteConfig: PublicRuntimeConfig = {
  icon: getEnv('SITE_ICON', '/icons/128.png'),
  title: getEnv('SITE_TITLE', 'hibana'),
  baseDirectory: getEnv('BASE_DIRECTORY', '/'),
  maxItems: parseNumberEnv('MAX_ITEMS', 100),
  // Stylesheets for fonts other than the built-in Inter and Fira Mono, which the site serves itself.
  // The link that once loaded those two from Google is dropped: it would only hold the page back.
  googleFontLinks: parseJsonEnv<string[]>('GOOGLE_FONT_LINKS', []).filter(link => link !== builtInFontsLink),
  // Custom footer HTML. Left empty, the footer shows a translated "Powered by hibana."
  footer: getEnv('SITE_FOOTER'),
  protectedRoutes: parseJsonEnv('PROTECTED_ROUTES', []),
  email: getEnv('SITE_EMAIL'),
  links: parseJsonEnv('SITE_LINKS', []),
  datetimeFormat: getEnv('DATETIME_FORMAT', 'YYYY-MM-DD HH:mm:ss'),
}

export default siteConfig
