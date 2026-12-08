import { flushPromises, mount } from '@vue/test-utils'
import { h, type FunctionalComponent } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import QrCode from './QrCode.vue'

const { load, reset } = vi.hoisted(() => ({ load: vi.fn(), reset: vi.fn() }))
vi.mock('@/store/modules/data', () => ({
  default: () => ({
    subURI: 'https://example.test/sub/',
    loadClientSubscription: load,
    resetSubToken: reset,
  }),
}))
vi.mock('notivue', () => ({ push: { error: vi.fn(), success: vi.fn() } }))

const content: FunctionalComponent = (_, { slots }) => h('div', slots.default?.())
const button: FunctionalComponent = (_, { slots }) => h('button', slots.default?.())
const qr: FunctionalComponent<{ value: string }> = ({ value }) => h('span', { class: 'test-qr' }, value)

function openDialog() {
  return mount(QrCode, {
    props: { id: 1, visible: true },
    global: {
      components: {
        'v-dialog': content, 'v-card': content, 'v-card-title': content,
        'v-row': content, 'v-col': content, 'v-spacer': content,
        'v-icon': content, 'v-divider': content, 'v-skeleton-loader': content,
        'v-card-text': content, 'v-tabs': content, 'v-tab': content,
        'v-window': content, 'v-window-item': content, 'v-btn': button,
        'v-alert': content, 'v-chip': content,
      },
      stubs: { QrcodeVue: qr },
      mocks: { $t: (key: string) => key },
    },
  })
}

describe('subscription token reset', () => {
  beforeEach(() => {
    load.mockReset().mockResolvedValue({ name: 'alice', subToken: 'old-credential' })
    reset.mockReset()
    vi.stubGlobal('confirm', vi.fn(() => true))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('hides QRs during reset and displays only the confirmed replacement', async () => {
    let finish!: (token: string) => void
    reset.mockReturnValue(new Promise<string>(resolve => { finish = resolve }))
    const wrapper = openDialog()
    await flushPromises()
    const initial = wrapper.findAll('.test-qr').map(code => code.text())
    expect(initial).toHaveLength(6)
    expect(initial).toContain('ghostlane://add/https://example.test/sub/alice?token=old-credential')
    await wrapper.get('button').trigger('click')
    expect(wrapper.findAll('.test-qr')).toHaveLength(0)
    finish('new-credential')
    await flushPromises()
    const values = wrapper.findAll('.test-qr').map(code => code.text())
    expect(values).toHaveLength(6)
    expect(values.every(value => value.includes('new-credential'))).toBe(true)
    expect(values).toContain('ghostlane://add/https://example.test/sub/alice?token=new-credential')
    expect(wrapper.text()).not.toContain('old-credential')
    wrapper.unmount()
  })

  it('discards a read that began before an uncertain reset finished', async () => {
    let finishReset!: (token: null) => void
    reset.mockReturnValue(new Promise<null>(resolve => { finishReset = resolve }))
    const wrapper = openDialog()
    await flushPromises()
    await wrapper.get('button').trigger('click')
    await wrapper.setProps({ visible: false })
    let finishRead!: (client: { name: string, subToken: string }) => void
    load.mockReturnValueOnce(new Promise(resolve => { finishRead = resolve }))
    await wrapper.setProps({ visible: true })
    finishReset(null)
    await flushPromises()
    finishRead({ name: 'alice', subToken: 'old-credential' })
    await flushPromises()
    expect(wrapper.findAll('.test-qr')).toHaveLength(0)
    expect(wrapper.text()).toContain('client.subscriptionUnavailable')
    expect(load).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
})
