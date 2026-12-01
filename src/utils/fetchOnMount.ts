import { useEffect, useState } from 'react'

// Text fetched this session, keyed by URL. It lives in memory only, so moving around the site reuses
// it and a full page refresh fetches again: the same lifetime as the folder listings.
const cache = new Map<string, string>()
const MAX_CACHED = 50

const remember = (url: string, text: string) => {
  cache.delete(url)
  cache.set(url, text)
  if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value as string)
}

export default function useFileContent(url: string): { response: string; error: string; validating: boolean } {
  const [response, setResponse] = useState(() => cache.get(url) ?? '')
  const [validating, setValidating] = useState(() => !cache.has(url))
  const [error, setError] = useState('')

  useEffect(() => {
    const cached = cache.get(url)
    if (cached !== undefined) {
      setResponse(cached)
      setError('')
      setValidating(false)
      return
    }

    const controller = new AbortController()
    const { signal } = controller

    setValidating(true)
    setError('')

    fetch(url, { headers: { Accept: 'text/plain, */*' }, signal })
      .then(response => {
        if (!response.ok) throw new Error(response.statusText || `Request failed with ${response.status}`)
        return response.text()
      })
      .then(text => {
        remember(url, text)
        if (!signal.aborted) setResponse(text)
      })
      .catch(error => {
        if (!signal.aborted) setError(error.message)
      })
      .finally(() => {
        if (!signal.aborted) setValidating(false)
      })

    return () => controller.abort()
  }, [url])

  return { response, error, validating }
}
