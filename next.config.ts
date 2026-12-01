import type { NextConfig } from 'next'

import { acceptLanguageRules, localeCookie, locales } from './src/i18n/locales'

const everyPath = '/:path*'

// Crawlers are blocked unless ALLOW_CRAWLERS=true: robots.txt disallows everything, every response is
// marked noindex, and user agents containing bot/crawl/spider get a 403.
const blockCrawlers = process.env.ALLOW_CRAWLERS !== 'true'
const anyCase = (word: string) => word.replace(/[a-z]/g, c => `[${c}${c.toUpperCase()}]`)
const crawlerUserAgent = `.*(?:${['bot', 'crawl', 'spider'].map(anyCase).join('|')}).*`
const localised = (lang: string) => `/l10n/${lang}/:path*`

const nextConfig: NextConfig = {
  // 16.3 generates AGENTS.md/CLAUDE.md on dev by default; opt out.
  agentRules: false,
  // Bundle server dependencies into the function output. Without this, Turbopack emits hashed
  // external-module references that fail to load under Bun, e.g. "Failed to load external module
  // crypto-js-<hash>/sha256.js" and "@videojs/react-<hash>".
  bundlePagesRouterDependencies: true,
  trailingSlash: true,
  transpilePackages: ['react-syntax-highlighter', 'highlight.js', 'lowlight'],
  images: {
    unoptimized: true,
  },
  async headers() {
    return blockCrawlers ? [{ source: everyPath, headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }] : []
  },
  async rewrites() {
    const robotsRule = { source: '/robots.txt', destination: '/api/robots' }
    const crawlerRule = {
      // Every path except robots.txt (rewritten to /api/robots above), so crawlers can still read it.
      source: '/:path((?!api/robots).*)',
      has: [{ type: 'header' as const, key: 'user-agent', value: crawlerUserAgent }],
      destination: '/api/robots?blocked',
    }
    const localeRules = [
      {
        source: everyPath,
        has: [{ type: 'cookie' as const, key: localeCookie, value: `(?<lang>${locales.join('|')})` }],
        destination: localised(':lang'),
      },
      ...acceptLanguageRules.map(({ locale, value }) => ({
        source: everyPath,
        has: [{ type: 'header' as const, key: 'accept-language', value }],
        destination: localised(locale),
      })),
      { source: everyPath, destination: localised('en') },
    ]
    return { beforeFiles: blockCrawlers ? [robotsRule, crawlerRule] : [robotsRule], afterFiles: localeRules }
  },
}

export default nextConfig
