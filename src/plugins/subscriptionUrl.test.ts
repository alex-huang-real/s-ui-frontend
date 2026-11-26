import { describe, expect, it } from 'vitest'
import { subscriptionUrl } from './subscriptionUrl'

describe('subscriptionUrl', () => {
  it('escapes the name and keeps other custom query parameters when choosing a format', () => {
    const base = 'https://example.test:8443/custom/sub?source=panel&token=old&format=happ'
    const name = '用户 +/%'
    for (const format of ['json', 'clash', 'happ'] as const) {
      const result = new URL(subscriptionUrl(base, name, 'new-token', format)!)
      expect(result.origin).toBe('https://example.test:8443')
      expect(result.pathname).toBe('/custom/sub/%E7%94%A8%E6%88%B7%20%2B%2F%25')
      expect(result.searchParams.get('source')).toBe('panel')
      expect(result.searchParams.getAll('token')).toEqual(['new-token'])
      expect(result.searchParams.getAll('format')).toEqual([format])
    }
    expect(new URL(subscriptionUrl(base, name, 'new-token')!).searchParams.has('format')).toBe(false)
  })

  it('does not generate a link without a token or a valid HTTP base URL', () => {
    expect(subscriptionUrl('https://example.test/sub/', 'alice', '')).toBeNull()
    expect(subscriptionUrl('javascript:alert(1)', 'alice', 'token')).toBeNull()
    expect(subscriptionUrl('', 'alice', 'token')).toBeNull()
  })
})
