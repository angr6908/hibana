import { getEnv } from './env'

const apiConfig = {
  cacheControlHeader: getEnv('CACHE_CONTROL_HEADER', 'max-age=0, s-maxage=60, stale-while-revalidate'),
}

export default apiConfig
