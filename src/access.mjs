/**
 * Parse access mode configuration from environment variables.
 * Defaults to strict local-only mode unless NVA_MODE=public.
 */
export function accessConfig(env = process.env) {
  const mode = (env.NVA_MODE || 'local').trim().toLowerCase() === 'public' ? 'public' : 'local'
  const allowedHosts = (env.NVA_ALLOWED_HOSTS || '')
    .split(',')
    .map(item => item.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''))
    .filter(Boolean)
  return { mode, allowedHosts }
}

/** Check whether the incoming Host header is permitted for the configured mode. */
export function isAllowedHost(host, port, config) {
  if (!host) return false
  const localHosts = [`127.0.0.1:${port}`, `localhost:${port}`]
  if (localHosts.includes(host)) return true
  if (config.mode !== 'public') return false
  return config.allowedHosts.length === 0 || config.allowedHosts.includes(host)
}

/** Check whether the Origin header matches the request Host for mutating API calls. */
export function isAllowedOrigin(origin, host, config) {
  if (!origin || !host) return false
  if (origin === `http://${host}`) return true
  return config.mode === 'public' && origin === `https://${host}`
}

