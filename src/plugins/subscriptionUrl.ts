export function subscriptionUrl(base: string, name: string, token: string, format?: 'json' | 'clash' | 'happ'): string | null {
  if (!token || !name || name === '.' || name === '..') return null
  try {
    const url = new URL(base)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    url.pathname = url.pathname.replace(/\/?$/, '/') + encodeURIComponent(name)
    url.hash = ''
    url.searchParams.set('token', token)
    if (format) {
      url.searchParams.set('format', format)
    } else {
      url.searchParams.delete('format')
    }
    return url.href
  } catch {
    return null
  }
}
