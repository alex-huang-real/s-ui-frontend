import { describe, expect, it } from 'vitest'
import { changeKeys, previewKeys } from './access'

describe('exact access', () => {
  const original = ['remote:1:reality', 'local:2']
  it('preserves exceptions and original order', () => {
    expect(changeKeys(original, 'change_limits', ['remote:1:hysteria2'])).toEqual(original)
    expect(changeKeys(original, 'add_inbounds', ['local:2', 'local:1'])).toEqual([...original, 'local:1'])
    expect(changeKeys(original, 'remove_inbounds', ['local:2'])).toEqual(['remote:1:reality'])
  })
  it('previews remote-only users and revocation', () => {
    expect(previewKeys(original, ['remote:1:hysteria2', 'remote:1:reality'])).toEqual({
      added: ['remote:1:hysteria2'], kept: ['remote:1:reality'], removed: ['local:2'],
    })
    expect(previewKeys(original, []).removed).toEqual(original)
  })
})
