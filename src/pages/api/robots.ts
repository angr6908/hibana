import type { NextApiRequest, NextApiResponse } from 'next'

// Served for /robots.txt, and with ?blocked for crawler requests (see next.config.ts).
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const allow = process.env.ALLOW_CRAWLERS === 'true'
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400')
  res.status('blocked' in req.query ? 403 : 200).send(`User-agent: *\n${allow ? 'Allow' : 'Disallow'}: /\n`)
}
